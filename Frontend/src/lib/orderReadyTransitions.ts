import { CustomerOrderDTO } from "../types";

export function findNewlyReadyOrderIds(
  previousStatuses: Record<number, string>,
  nextOrders: CustomerOrderDTO[]
): {
  nextStatuses: Record<number, string>;
  newlyReadyOrderIds: number[];
} {
  const nextStatuses: Record<number, string> = {};
  const newlyReadyOrderIds: number[] = [];

  nextOrders.forEach((order) => {
    nextStatuses[order.id] = order.status;
    const previousStatus = previousStatuses[order.id];

    if (previousStatus && previousStatus !== "READY" && order.status === "READY") {
      newlyReadyOrderIds.push(order.id);
    }
  });

  return {
    nextStatuses,
    newlyReadyOrderIds,
  };
}
