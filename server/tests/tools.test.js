import assert from 'node:assert/strict';
import { executeAriaTool } from '../services/tools.js';
import { resetOrders, getOrders } from '../data/store.js';

function createCtx() {
  return {
    toolsUsed: [],
    customerVerified: false,
    orderId: null,
    customerName: null,
    verifiedOrderIds: new Set(),
    handedOffToHuman: false,
    handoff: null
  };
}

resetOrders();

// 1. Refuse wrong phone digits
{
  const ctx = createCtx();
  const res = executeAriaTool('get_order_details', { order_id: 'ORD-101', phone_last_4: '9999' }, ctx);
  assert.equal(res.ok, false);
  assert.equal(res.verified, false);
  assert.equal(ctx.customerVerified, false);
}

// 2. Verify valid order + phone (including noisy STT punctuation like "ORD? 101.")
{
  const ctx = createCtx();
  const res = executeAriaTool('get_order_details', { order_id: 'ORD? 101.', phone_last_4: '4321' }, ctx);
  assert.equal(res.ok, true);
  assert.equal(res.verified, true);
  assert.equal(res.order.customer, 'Priya Sharma');
  assert.equal(res.order.status, 'Out for Delivery');
}

// 3. Refuse cancelling Shipped / Out for Delivery order in code even if confirmed=true
{
  const ctx = createCtx();
  const res = executeAriaTool('cancel_order', { order_id: 'ORD-105', phone_last_4: '7345', confirmed: true }, ctx);
  assert.equal(res.ok, false);
  assert.equal(res.refused_by_policy, true);
  assert.equal(res.current_status, 'Shipped');
}

// 4. Refuse cancelling Processing order if confirmed !== true
{
  const ctx = createCtx();
  const res = executeAriaTool('cancel_order', { order_id: 'ORD-103', phone_last_4: '1177', confirmed: false }, ctx);
  assert.equal(res.ok, false);
  assert.equal(res.needs_confirmation, true);
}

// 5. Cancel Processing order when verified + confirmed=true and verify persistence
{
  const ctx = createCtx();
  const res = executeAriaTool('cancel_order', { order_id: 'ORD-103', phone_last_4: '1177', confirmed: true }, ctx);
  assert.equal(res.ok, true);
  assert.equal(res.cancelled, true);
  assert.equal(res.order.status, 'Cancelled');

  const orders = getOrders();
  const ord103 = orders.find((o) => o.orderId === 'ORD-103');
  assert.equal(ord103.status, 'Cancelled');
}

// 6. Transfer to human records summary
{
  const ctx = createCtx();
  const res = executeAriaTool(
    'transfer_to_human',
    {
      order_id: 'ORD-106',
      customer_name: 'Imran Khan',
      reason: 'Damaged product received',
      summary: 'Rose Toner glass bottle arrived cracked.'
    },
    ctx
  );
  assert.equal(res.ok, true);
  assert.equal(res.handed_off, true);
  assert.equal(res.handoff.order_id, 'ORD-106');
}

resetOrders();
console.log('All tool policy & verification tests passed!');
