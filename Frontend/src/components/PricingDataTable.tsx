import React from 'react';

interface PricingData {
  id: number;
  itemName: string;
  sellingPrice: number;
  costPrice: number;
  profitAmount: number;
  marginPercentage: number;
  below60: boolean;
  suggestedMinimumPrice: number;
}

interface PricingDataTableProps {
  data: PricingData[];
  loading: boolean;
  error: string | null;
}

export const PricingDataTable: React.FC<PricingDataTableProps> = ({ data, loading, error }) => {
  const getMarginColor = (marginPercentage: number): string => {
    if (marginPercentage >= 60) {
      return 'text-green-600 font-semibold';
    }
    return 'text-red-600 font-semibold';
  };

  const getMarginBgColor = (marginPercentage: number): string => {
    if (marginPercentage >= 60) {
      return 'bg-green-50 border-l-4 border-green-500';
    }
    return 'bg-red-50 border-l-4 border-red-500';
  };

  const getStatusBadge = (below60: boolean): React.ReactNode => {
    if (below60) {
      return (
        <span className="inline-block px-3 py-1 bg-red-100 text-red-800 rounded-full text-xs font-bold">
          ⚠️ Below Target
        </span>
      );
    }
    return (
      <span className="inline-block px-3 py-1 bg-green-100 text-green-800 rounded-full text-xs font-bold">
        ✓ Meets Target
      </span>
    );
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="text-center">
          <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
          <p className="mt-4 text-slate-600 font-medium">Loading pricing data...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-red-50 border border-red-200 rounded-xl p-6 text-center">
        <p className="text-red-800 font-semibold">Error loading pricing data</p>
        <p className="text-red-600 text-sm mt-2">{error}</p>
      </div>
    );
  }

  if (!data || data.length === 0) {
    return (
      <div className="bg-slate-50 border-2 border-dashed border-slate-300 rounded-xl p-12 text-center">
        <p className="text-slate-600 font-medium">No menu items found</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Desktop Table View */}
      <div className="hidden lg:block overflow-x-auto rounded-xl border border-slate-200 shadow-lg">
        <table className="w-full">
          <thead>
            <tr className="bg-slate-900 text-white">
              <th className="px-6 py-4 text-left font-bold">Item Name</th>
              <th className="px-6 py-4 text-right font-bold">Cost Price</th>
              <th className="px-6 py-4 text-right font-bold">Selling Price</th>
              <th className="px-6 py-4 text-right font-bold">Profit</th>
              <th className="px-6 py-4 text-right font-bold">Margin %</th>
              <th className="px-6 py-4 text-center font-bold">Status</th>
              <th className="px-6 py-4 text-right font-bold">Min. Price (60%)</th>
            </tr>
          </thead>
          <tbody>
            {data.map((item, idx) => (
              <tr
                key={item.id}
                className={`${getMarginBgColor(
                  item.marginPercentage
                )} border-b border-slate-200 transition-colors hover:bg-slate-100 ${
                  idx % 2 === 0 ? 'bg-white' : 'bg-slate-50'
                }`}
              >
                <td className="px-6 py-4 font-semibold text-slate-900">{item.itemName}</td>
                <td className="px-6 py-4 text-right text-slate-700">
                  ${item.costPrice.toFixed(2)}
                </td>
                <td className="px-6 py-4 text-right text-slate-700 font-semibold">
                  ${item.sellingPrice.toFixed(2)}
                </td>
                <td className="px-6 py-4 text-right text-slate-700">
                  ${item.profitAmount.toFixed(2)}
                </td>
                <td className={`px-6 py-4 text-right ${getMarginColor(item.marginPercentage)}`}>
                  {item.marginPercentage.toFixed(2)}%
                </td>
                <td className="px-6 py-4 text-center">{getStatusBadge(item.below60)}</td>
                <td className="px-6 py-4 text-right">
                  {item.below60 ? (
                    <span className="text-red-600 font-bold">
                      ${item.suggestedMinimumPrice.toFixed(2)}
                    </span>
                  ) : (
                    <span className="text-slate-400">N/A</span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Mobile Card View */}
      <div className="lg:hidden space-y-4">
        {data.map((item) => (
          <div
            key={item.id}
            className={`${getMarginBgColor(
              item.marginPercentage
            )} rounded-xl p-5 shadow-md`}
          >
            <div className="flex items-start justify-between mb-4">
              <h3 className="font-bold text-lg text-slate-900">{item.itemName}</h3>
              <div>{getStatusBadge(item.below60)}</div>
            </div>

            <div className="grid grid-cols-2 gap-4 mb-4">
              <div>
                <p className="text-xs text-slate-600 font-semibold uppercase">Cost Price</p>
                <p className="text-lg font-bold text-slate-900">
                  ${item.costPrice.toFixed(2)}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-600 font-semibold uppercase">Selling Price</p>
                <p className="text-lg font-bold text-slate-900">
                  ${item.sellingPrice.toFixed(2)}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-600 font-semibold uppercase">Profit</p>
                <p className="text-lg font-bold text-slate-900">
                  ${item.profitAmount.toFixed(2)}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-600 font-semibold uppercase">Margin</p>
                <p className={`text-lg font-bold ${getMarginColor(item.marginPercentage)}`}>
                  {item.marginPercentage.toFixed(2)}%
                </p>
              </div>
            </div>

            {item.below60 && (
              <div className="bg-red-100 border border-red-300 rounded-lg p-3 mt-4">
                <p className="text-xs font-bold text-red-800 uppercase mb-2">
                  ⚠️ Suggested Minimum Price (60% Margin)
                </p>
                <p className="text-2xl font-bold text-red-600">
                  ${item.suggestedMinimumPrice.toFixed(2)}
                </p>
              </div>
            )}
          </div>
        ))}
      </div>

      {/* Summary Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-gradient-to-br from-slate-50 to-slate-100 rounded-xl p-6 border border-slate-200">
          <p className="text-xs font-bold text-slate-600 uppercase tracking-wider mb-2">Total Items</p>
          <p className="text-3xl font-bold text-slate-900">{data.length}</p>
        </div>

        <div className="bg-gradient-to-br from-green-50 to-green-100 rounded-xl p-6 border border-green-200">
          <p className="text-xs font-bold text-green-700 uppercase tracking-wider mb-2">
            Meeting Target
          </p>
          <p className="text-3xl font-bold text-green-700">
            {data.filter((d) => !d.below60).length}
          </p>
        </div>

        <div className="bg-gradient-to-br from-red-50 to-red-100 rounded-xl p-6 border border-red-200">
          <p className="text-xs font-bold text-red-700 uppercase tracking-wider mb-2">
            Below 60% Target
          </p>
          <p className="text-3xl font-bold text-red-700">
            {data.filter((d) => d.below60).length}
          </p>
        </div>

        <div className="bg-gradient-to-br from-blue-50 to-blue-100 rounded-xl p-6 border border-blue-200">
          <p className="text-xs font-bold text-blue-700 uppercase tracking-wider mb-2">
            Avg. Margin
          </p>
          <p className="text-3xl font-bold text-blue-700">
            {(data.reduce((sum, d) => sum + d.marginPercentage, 0) / data.length).toFixed(1)}%
          </p>
        </div>
      </div>
    </div>
  );
};

export default PricingDataTable;
