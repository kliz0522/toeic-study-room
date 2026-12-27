import {DatabaseSync} from 'node:sqlite';
import {createHash} from 'node:crypto';

const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const day = 86400000;
const date = ms => new Date(ms).toISOString().slice(0,10);
function periods(now) {
  const local = new Date(now + 8 * 3600000);
  const monday = local.getTime() - ((local.getUTCDay()+6)%7)*day;
  return {today: date(local), week: date(monday), month: date(local).slice(0,7)};
}

export function validEvent(value) {
  return value && typeof value === 'object' && Object.keys(value).length === 3 &&
    ['visitor','event'].every(key => typeof value[key] === 'string' && uuid.test(value[key])) &&
    [10,20].includes(value.questions);
}

export function createStats(path, clock = Date.now) {
  const db = new DatabaseSync(path);
  db.exec(`
    CREATE TABLE IF NOT EXISTS totals (id INTEGER PRIMARY KEY, since TEXT, sessions INTEGER, questions INTEGER);
    CREATE TABLE IF NOT EXISTS receipts (digest TEXT PRIMARY KEY);
    CREATE TABLE IF NOT EXISTS active (period TEXT, digest TEXT, PRIMARY KEY(period,digest));
  `);
  db.prepare('INSERT OR IGNORE INTO totals VALUES(1,?,0,0)').run(periods(clock()).today);
  const hash = value => createHash('sha256').update(value).digest('hex');
  const count = db.prepare('SELECT count(*) AS n FROM active WHERE period=?');
  const add = db.prepare('INSERT OR IGNORE INTO active VALUES(?,?)');
  const clear = db.prepare('DELETE FROM active WHERE period NOT IN (?,?)');
  function current() {
    const {week,month} = periods(clock());
    clear.run(week,month);
    return [week,month];
  }
  current();
  return {
    record(value) {
      if (!validEvent(value)) throw new TypeError('Invalid event');
      db.exec('BEGIN IMMEDIATE');
      try {
        const inserted = db.prepare('INSERT OR IGNORE INTO receipts VALUES(?)').run(hash(value.event.toLowerCase())).changes;
        if (inserted) {
          for (const period of current()) add.run(period,hash(period+value.visitor.toLowerCase()));
          db.prepare('UPDATE totals SET sessions=sessions+1,questions=questions+? WHERE id=1').run(value.questions);
        }
        db.exec('COMMIT');
      } catch (err) {
        db.exec('ROLLBACK');
        throw err;
      }
    },
    summary() {
      const [week,month] = current();
      return {...db.prepare('SELECT since,sessions,questions FROM totals').get(),
        weekly:count.get(week).n, monthly:count.get(month).n};
    },
    close() { db.close(); }
  };
}
