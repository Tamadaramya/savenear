export function impactMetrics(rows) {
  return rows.reduce(
    (total, row) => ({
      completedOrders: total.completedOrders + row.completedOrders,
      itemsCollected: total.itemsCollected + row.itemsCollected,
      moneySaved: Math.round((total.moneySaved + row.moneySaved) * 100) / 100,
    }),
    { completedOrders: 0, itemsCollected: 0, moneySaved: 0 }
  );
}

export const impactPipeline = (match) => [
  { $match: { ...match, status: 'completed' } },
  {
    $project: {
      itemCount: { $sum: '$items.quantity' },
      savings: {
        $sum: {
          $map: {
            input: '$items',
            as: 'item',
            in: {
              $multiply: [
                { $max: [0, { $subtract: [{ $ifNull: ['$$item.originalPrice', '$$item.price'] }, '$$item.price'] }] },
                '$$item.quantity',
              ],
            },
          },
        },
      },
    },
  },
  {
    $group: {
      _id: null,
      completedOrders: { $sum: 1 },
      itemsCollected: { $sum: '$itemCount' },
      moneySaved: { $sum: '$savings' },
    },
  },
];
