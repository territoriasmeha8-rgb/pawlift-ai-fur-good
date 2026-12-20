import sqlite3,tempfile
from pathlib import Path
from concurrent.futures import ThreadPoolExecutor
from contextlib import closing
from settlement import SCHEMA,settle

def test():
    with tempfile.TemporaryDirectory() as folder:
        db=Path(folder)/'mock.db'
        with closing(sqlite3.connect(db)) as c:
            c.executescript(SCHEMA)
            c.executemany('INSERT INTO bills VALUES(?,?,?,?,?,?,0)',[
                ('A','inv1',6,2,4,500),('B','inv2',12,3,5,500)])
            c.commit()
            def expect_rejection(fn):
                try: fn()
                except ValueError: return
                raise AssertionError('Invalid settlement accepted')
            expect_rejection(lambda:settle(db,'e','c',3,[('A',2,0),('B',1,1)],40))
            assert c.execute("SELECT sum(revision) FROM bills").fetchone()[0]==0
            expect_rejection(lambda:settle(db,'e','c',2,[('A',2,0)],500))
            expect_rejection(lambda:settle(db,'e','c',3,[('A',3,0)],150))
            expect_rejection(lambda:settle(db,'e','c',3,[('A',2,0)],110))
            expect_rejection(lambda:settle(db,'e','c',2,[('A',1,0),('A',1,0)],10))
            def race(i):
                try: return settle(db,'event'+str(i),'charge'+str(i),2,[('A',2,0)],42)
                except ValueError: return 'stale'
            with ThreadPoolExecutor(8) as pool:
                outcomes=list(pool.map(race,range(24)))
            assert outcomes.count(4)==1 and outcomes.count('stale')==23
            winner=outcomes.index(4)
            assert race(winner)=='duplicate'
            assert settle(db,'repeat','charge'+str(winner),2,[('A',2,0)],42)=='duplicate'
            assert settle(db,'e1','c1',1,[('B',1,0)],43)==0
            assert settle(db,'e2','c2',2,[('B',2,1)],44)==5
            assert settle(db,'e3','c3',1,[('B',1,2)],45)==0
            assert c.execute('SELECT sum(sponsor),sum(donor) FROM disbursements').fetchone()==(9,6)
            assert c.execute('SELECT sum(room),sum(reserve) FROM bills').fetchone()==(3,0)
            print('One winner among 24 conflicting settlements. Duplicate, partial, expiry, amount, cap and rollback tests passed.')
if __name__=='__main__':test()
