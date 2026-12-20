"""Offline settlement reference only. No network, provider, real payments or credentials.
Call only after provider verification and matching a stored, consented payment intent.
Money is in RM5 units. A rejected charge requires reconciliation by the caller.
"""
import sqlite3
from contextlib import closing

SCHEMA = """
CREATE TABLE IF NOT EXISTS bills(
 id TEXT PRIMARY KEY, invoice_ref TEXT UNIQUE NOT NULL,
 room INTEGER NOT NULL CHECK(room>=0),
 threshold INTEGER NOT NULL CHECK(threshold>=0),
 reserve INTEGER NOT NULL CHECK(reserve>=0),
 deadline INTEGER NOT NULL, revision INTEGER NOT NULL DEFAULT 0,
 CHECK(room>=threshold+reserve),
 CHECK((threshold=0)=(reserve=0))
);
CREATE TABLE IF NOT EXISTS receipts(
 event TEXT PRIMARY KEY, charge TEXT UNIQUE NOT NULL,
 donor INTEGER NOT NULL, sponsor INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS disbursements(
 charge TEXT NOT NULL, bill TEXT NOT NULL, donor INTEGER NOT NULL, sponsor INTEGER NOT NULL,
 PRIMARY KEY(charge,bill)
);
"""
def settle(db,event,charge,paid,items,now):
    """items is a list of (bill ID, gift units, reviewed revision) from trusted storage.
    now is trusted provider payment time. Caller authenticates and confirms MYR first.
    A revision conflict blocks the entire charge instead of rerouting silently.
    """
    if not event or not charge or type(paid)!=int or not 1<=paid<=100:
        raise ValueError('Missing ID or invalid amount')
    if len({r[0] for r in items})!=len(items) or not items or len(items)>4:
        raise ValueError('Invalid bill list')
    if any(type(v)!=int or v<1 for _,v,_ in items) or sum(v for _,v,_ in items)!=paid:
        raise ValueError('Payment mismatch')
    with closing(sqlite3.connect(db,timeout=5)) as c, c:
        c.execute("BEGIN IMMEDIATE")
        if c.execute("SELECT 1 FROM receipts WHERE event=? OR charge=?", (event,charge)).fetchone():
            return 'duplicate'
        released=0
        for bill,units,revision in items:
            data=c.execute("SELECT room,threshold,reserve,deadline,revision FROM bills WHERE id=?",(bill,)).fetchone()
            if not data or data[4]!=revision: raise ValueError('Stale or missing bill')
            g,t,b,deadline,_=data
            if b and now>=deadline: raise ValueError('Expired, request new quote')
            if units>g-b: raise ValueError('Invoice cap')
            pay=b if units>=t else 0
            c.execute("UPDATE bills SET room=?,threshold=?,reserve=?,revision=revision+1 WHERE id=?",
                      (g-units-pay,max(t-units,0),b-pay,bill))
            c.execute("INSERT INTO disbursements VALUES(?,?,?,?)",(charge,bill,units,pay))
            released+=pay
        c.execute("INSERT INTO receipts VALUES(?,?,?,?)",(event,charge,paid,released))
        return released
