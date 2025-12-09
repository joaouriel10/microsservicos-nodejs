import { orders } from "./channels/orders.ts";

orders.consume("orders", async (message) => {
  if (!message) {
    return null;
  }

  console.log(message?.content.toString());

  orders.ack(message);
}, {
  noAck: false, // Reconhecer se a mensagem foi bem sucedida
})