import { findOrderById, normalizeOrderId, updateOrderStatus } from '../data/store.js';

export const ARIA_TOOL_DEFINITIONS = [
  {
    type: 'function',
    function: {
      name: 'get_order_details',
      description:
        'Look up an Aura Skincare order. Requires BOTH the order_id (e.g., ORD-101) AND the last 4 digits of the customer phone number for verification. Never share order details unless this tool returns verified=true.',
      parameters: {
        type: 'object',
        properties: {
          order_id: {
            type: 'string',
            description: 'The order ID, e.g., ORD-101, ORD-103.'
          },
          phone_last_4: {
            type: 'string',
            description: 'Exactly the last 4 digits of the customer phone number.'
          }
        },
        required: ['order_id', 'phone_last_4']
      }
    }
  },
  {
    type: 'function',
    function: {
      name: 'cancel_order',
      description:
        'Cancel an Aura Skincare order. Requires verified order_id, phone_last_4, AND confirmed=true after the customer explicitly confirms they want to cancel that specific order. Code enforces that only orders in Processing status can be cancelled.',
      parameters: {
        type: 'object',
        properties: {
          order_id: {
            type: 'string',
            description: 'The order ID to cancel, e.g., ORD-103.'
          },
          phone_last_4: {
            type: 'string',
            description: 'The last 4 digits of the customer phone number.'
          },
          confirmed: {
            type: 'boolean',
            description:
              'Must be true ONLY after Aria has repeated the order ID and item name to the customer and the customer clearly replied yes.'
          }
        },
        required: ['order_id', 'phone_last_4', 'confirmed']
      }
    }
  },
  {
    type: 'function',
    function: {
      name: 'transfer_to_human',
      description:
        'Transfer the customer to a human support specialist. Use when the product arrived damaged/defective, when the customer asks for a human, or when policies do not cover the question.',
      parameters: {
        type: 'object',
        properties: {
          reason: {
            type: 'string',
            description: 'Short category/reason, e.g., Damaged product received, Customer requested human, Out-of-policy query.'
          },
          summary: {
            type: 'string',
            description: 'Brief 1-2 sentence handoff summary so the customer does not have to repeat themselves.'
          },
          order_id: {
            type: 'string',
            description: 'Order ID if known, otherwise omit or null.'
          },
          customer_name: {
            type: 'string',
            description: 'Customer name if verified/known, otherwise omit.'
          }
        },
        required: ['reason', 'summary']
      }
    }
  }
];

function cleanPhoneLast4(raw) {
  const digits = String(raw || '').replace(/\D/g, '');
  if (digits.length > 4) return digits.slice(-4);
  return digits;
}

export function executeAriaTool(toolName, rawArgs, sessionContext) {
  const args = rawArgs && typeof rawArgs === 'object' ? rawArgs : {};

  if (!sessionContext.toolsUsed.includes(toolName)) {
    sessionContext.toolsUsed.push(toolName);
  }

  if (toolName === 'get_order_details') {
    const orderId = normalizeOrderId(args.order_id);
    const phoneLast4 = cleanPhoneLast4(args.phone_last_4);

    if (!orderId || !/^ORD-\d{3}$/.test(orderId)) {
      return {
        ok: false,
        verified: false,
        error: 'Invalid or missing Order ID format. Ask the customer for their Order ID (like ORD-101).'
      };
    }
    if (!phoneLast4 || phoneLast4.length !== 4) {
      return {
        ok: false,
        verified: false,
        error: 'Missing or invalid 4-digit phone verification. Ask the customer for the last 4 digits of their phone number.'
      };
    }

    const order = findOrderById(orderId);
    if (!order) {
      return {
        ok: false,
        verified: false,
        error: `No order found matching ${orderId}. Ask the customer to re-check their Order ID.`
      };
    }

    if (order.phoneLast4 !== phoneLast4) {
      return {
        ok: false,
        verified: false,
        error: 'Phone verification failed: last 4 digits do not match our record. Do NOT reveal any order details; ask the customer to double-check.'
      };
    }

    sessionContext.customerVerified = true;
    sessionContext.orderId = order.orderId;
    sessionContext.customerName = order.customer;
    sessionContext.verifiedOrderIds.add(order.orderId);

    return {
      ok: true,
      verified: true,
      order: {
        order_id: order.orderId,
        customer: order.customer,
        item: order.item,
        value_inr: order.value,
        payment_method: order.paymentMethod,
        status: order.status,
        notes: order.notes
      }
    };
  }

  if (toolName === 'cancel_order') {
    const orderId = normalizeOrderId(args.order_id);
    const phoneLast4 = cleanPhoneLast4(args.phone_last_4);
    const confirmed = args.confirmed === true;

    const order = findOrderById(orderId);
    if (!order) {
      return {
        ok: false,
        cancelled: false,
        error: `Order ${orderId || '(missing)'} not found.`
      };
    }

    if (order.phoneLast4 !== phoneLast4) {
      return {
        ok: false,
        cancelled: false,
        error: 'Verification failed: phone last 4 digits do not match. Do not cancel or reveal details.'
      };
    }

    sessionContext.verifiedOrderIds.add(order.orderId);
    sessionContext.customerVerified = true;
    sessionContext.orderId = order.orderId;
    sessionContext.customerName = order.customer;

    if (!confirmed) {
      return {
        ok: false,
        cancelled: false,
        needs_confirmation: true,
        error: `Confirmation required: repeat Order ${order.orderId} (${order.item}) to the customer and wait for a clear yes before cancelling.`
      };
    }

    // CODE-ENFORCED POLICY RULE: Only orders in "Processing" can be cancelled!
    if (order.status !== 'Processing') {
      return {
        ok: false,
        cancelled: false,
        refused_by_policy: true,
        current_status: order.status,
        error: `Policy refusal enforced in code: Order ${order.orderId} is currently "${order.status}" and CANNOT be cancelled. Cancellation is only allowed while an order is in "Processing". If it is Shipped or Out for Delivery, the customer may refuse it at the door.`
      };
    }

    const updated = updateOrderStatus(
      order.orderId,
      'Cancelled',
      `Cancelled via voice support at ${new Date().toLocaleTimeString('en-IN')}`
    );

    sessionContext.orderCancelled = updated;
    if (typeof sessionContext.onOrderUpdated === 'function') {
      sessionContext.onOrderUpdated(updated);
    }

    return {
      ok: true,
      cancelled: true,
      order: {
        order_id: updated.orderId,
        customer: updated.customer,
        item: updated.item,
        status: updated.status,
        notes: updated.notes
      }
    };
  }

  if (toolName === 'transfer_to_human') {
    const resolvedOrderId = args.order_id ? normalizeOrderId(args.order_id) : sessionContext.orderId || null;
    const verifiedOrder =
      resolvedOrderId && sessionContext.verifiedOrderIds.has(resolvedOrderId)
        ? findOrderById(resolvedOrderId)
        : null;

    const handoffPayload = {
      customer: args.customer_name || verifiedOrder?.customer || sessionContext.customerName || 'Unverified Caller',
      order_id: resolvedOrderId,
      reason: args.reason || 'Customer requested human assistance',
      summary: args.summary || 'Caller requested to speak with a human support specialist.',
      timestamp: new Date().toISOString()
    };

    sessionContext.handedOffToHuman = true;
    sessionContext.handoff = handoffPayload;

    if (typeof sessionContext.onHumanHandoff === 'function') {
      sessionContext.onHumanHandoff(handoffPayload);
    }

    return {
      ok: true,
      handed_off: true,
      handoff: handoffPayload
    };
  }

  return {
    ok: false,
    error: `Unknown tool: ${toolName}`
  };
}
