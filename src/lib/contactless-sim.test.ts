import test from 'node:test';
import assert from 'node:assert/strict';
import { createContactlessSession, updateContactlessSession, requireApprovedContactlessSession, consumeContactlessSession, getContactlessSession } from './contactless-sim';
import { POST } from '../app/api/payments/contactless/route';
import { NextRequest } from 'next/server';

test('only an approved session for the same vehicle and amount authorizes a sale', () => {
  const session = createContactlessSession(1000, 'Auto demo', 'car-1');
  assert.throws(() => requireApprovedContactlessSession('', 'car-1', 1000));
  assert.throws(() => requireApprovedContactlessSession(session.id, 'car-1', 1000));
  updateContactlessSession(session.id, 'approved');
  assert.throws(() => requireApprovedContactlessSession(session.id, 'car-2', 1000));
  assert.throws(() => requireApprovedContactlessSession(session.id, 'car-1', 999));
  assert.doesNotThrow(() => requireApprovedContactlessSession(session.id, 'car-1', 1000));
  consumeContactlessSession(session.id);
  assert.throws(() => requireApprovedContactlessSession(session.id, 'car-1', 1000));
});

test('declined sessions cannot subsequently be approved', () => {
  const session = createContactlessSession(100, 'Auto', 'car-1');
  updateContactlessSession(session.id, 'declined');
  assert.equal(updateContactlessSession(session.id, 'approved')?.status, 'declined');
  assert.throws(() => requireApprovedContactlessSession(session.id, 'car-1', 100));
});

test('pending and approved sessions expire exactly at their deadline', (t) => {
  t.mock.timers.enable({ apis: ['Date'], now: 100000 });
  const pending = createContactlessSession(100, 'Auto', 'car-1');
  const approved = createContactlessSession(100, 'Auto', 'car-1');
  updateContactlessSession(approved.id, 'approved');
  t.mock.timers.tick(10 * 60 * 1000);
  assert.equal(getContactlessSession(pending.id)?.status, 'expired');
  assert.throws(() => requireApprovedContactlessSession(approved.id, 'car-1', 100));
});

test('session endpoint rejects requests without authorized seller', async () => {
 const r=await POST(new NextRequest('http://localhost/api/payments/contactless',{method:'POST',headers:{origin:'http://localhost'},body:JSON.stringify({amount:100,vehicle:'Auto',vehicleId:'car-1'})}));
 assert.equal(r.status,401);
});
test('approved contactless session is bound to its POS shift',()=>{
 const s=createContactlessSession(100,'Auto','car-1','turno-1');
 updateContactlessSession(s.id,'approved');
 assert.throws(()=>requireApprovedContactlessSession(s.id,'car-1',100,'turno-2'));
 assert.doesNotThrow(()=>requireApprovedContactlessSession(s.id,'car-1',100,'turno-1'));
});
