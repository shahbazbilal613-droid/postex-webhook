// server.js
const express = require("express");
const bodyParser = require("body-parser");
const fetch = require("node-fetch");

const app = express();
app.use(bodyParser.json());

// Shopify credentials (use environment variables on Render)
const SHOPIFY_TOKEN = process.env.SHOPIFY_TOKEN; 
const SHOP_NAME = process.env.SHOP_NAME; 
const API_VERSION = "2025-01";

// Mapping PostEx status → Shopify status
const POSTEX_TO_SHOPIFY = {
  "0001": "confirmed",          // At Merchant Warehouse
  "0015": "in_transit",         // Picked By PostEx
  "0004": "in_transit",         // Package on Route
  "Out For Delivery": "out_for_delivery",
  "0005": "delivered",          // Delivered
  "0013": "attempted_delivery", // Attempt Made
  "Returned": "failure"         // Returned
};

// Webhook endpoint PostEx will call
app.post("/postex-webhook", async (req, res) => {
  try {
    const data = req.body;

    const trackingNumber = data.trackingNumber;
    const statusCode = data.statusCode || data.statusName;

    const shopifyStatus = POSTEX_TO_SHOPIFY[statusCode] || "in_transit";

    console.log(`📦 Update for ${trackingNumber} → ${shopifyStatus}`);

    // TODO: Replace with real lookup (find Shopify order by tracking number)
    const orderId = "YOUR_ORDER_ID"; 
    const fulfillmentId = "YOUR_FULFILLMENT_ID";

    const url = `https://${SHOP_NAME}/admin/api/${API_VERSION}/orders/${orderId}/fulfillments/${fulfillmentId}.json`;

    await fetch(url, {
      method: "PUT",
      headers: {
        "X-Shopify-Access-Token": SHOPIFY_TOKEN,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        fulfillment: {
          tracking_number: trackingNumber,
          tracking_company: "PostEx",
          shipment_status: shopifyStatus
        }
      })
    });

    res.status(200).send("OK");
  } catch (err) {
    console.error("❌ Error:", err.message);
    res.status(500).send("Error");
  }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`🚀 Server running on port ${PORT}`));
