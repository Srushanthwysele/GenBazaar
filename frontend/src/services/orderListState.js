export async function loadOrderList(fetchOrders, pagination, fallbackError) {
  try {
    const result = await fetchOrders();
    if (!result || !Array.isArray(result.items)) {
      throw new Error("The order service returned an invalid response.");
    }
    return {
      items: result.items,
      pagination: result.pagination || { ...pagination, total: 0, pages: 0 },
      statusCounts: result.statusCounts || {},
      error: "",
    };
  } catch (error) {
    return {
      items: [],
      pagination: { ...pagination, total: 0, pages: 0 },
      statusCounts: {},
      error: error instanceof Error ? error.message : fallbackError,
    };
  }
}
