# Order Flow

## Current Order Lifecycle

```mermaid
flowchart LR
    Customer[Customer] --> Cart[Cart]
    Cart --> Checkout[Checkout Form]
    Checkout --> PlaceOrder[POST /api/order/place]
    PlaceOrder --> Controller[OrderController]
    Controller --> DB[(MongoDB)]
    DB --> Response[Order saved]
    Response --> Frontend[Orders page]
    Checkout --> PhonePeStart[POST /api/order/phonepe]
    PhonePeStart --> Reserve[Reserve inventory and save pending order]
    Reserve --> PhonePe[PhonePe hosted checkout]
    PhonePe --> Return[PaymentReturn status check]
    PhonePe --> Webhook[Authenticated PhonePe webhook]
    Return --> Transition[Verify status and transition order]
    Webhook --> Transition
    Transition --> DB
    Admin[Admin] --> AdminOrders[Admin Orders Panel]
    AdminOrders --> OrderList[POST /api/order/list]
    OrderList --> DB
    Admin --> UpdateStatus[POST /api/order/status]
    UpdateStatus --> DB
```

## Actual Behavior

- Customer adds products to cart
- Customer provides address and payment selection on checkout
- COD orders are priced from catalog data and created transactionally with inventory deduction
- PhonePe orders reserve stock and remain pending until PhonePe confirms payment; authenticated webhooks and server-side status checks update payment state
- Failed, expired, or cancelled PhonePe orders restore reserved stock; successful orders clear the purchased quantities from the cart
- Admin can view orders and update order status
- Admin delivery-status controls remain disabled for unpaid PhonePe orders

## Important Limitation

PhonePe checkout requires merchant credentials, SHA-authenticated webhook credentials, a configured PhonePe dashboard webhook, and MongoDB replica-set transaction support. The integration has automated unit coverage for API URL construction and webhook authorization, but still requires merchant sandbox/UAT testing. Razorpay is not integrated.
