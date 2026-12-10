import React, { useState, useEffect } from 'react';
import { MessageSquare, Star, User } from 'lucide-react';
import api from '../../api/axios';
import RatingStars from '../../components/common/RatingStars';

const ShopAdminReviews = () => {
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchReviews = async () => {
      try {
        setLoading(true);
        const res = await api.get('/reviews/shop');
        if (res.data.success) {
          setReviews(res.data.reviews);
        }
      } catch (err) {
        console.error('Failed to load shop reviews', err);
      } finally {
        setLoading(false);
      }
    };

    fetchReviews();
  }, []);

  if (loading) {
    return (
      <div className="py-20 text-center">
        <div className="w-10 h-10 border-4 border-emerald-600 border-t-transparent rounded-full animate-spin mx-auto mb-3"></div>
        <p className="text-sm text-slate-500">Loading customer reviews...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h2 className="text-2xl font-black text-slate-900">Customer Product Reviews</h2>
        <p className="text-xs text-slate-500 mt-0.5">Read feedback submitted by verified buyers of your store's products.</p>
      </div>

      {reviews.length === 0 ? (
        <div className="bg-white p-12 rounded-3xl border border-slate-200 text-center shadow-xs">
          <MessageSquare size={40} className="mx-auto text-slate-300 mb-3" />
          <h3 className="font-bold text-slate-800">No reviews received yet</h3>
          <p className="text-xs text-slate-500 mt-1">Verified customers will be able to review their items after purchase.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {reviews.map((rev) => (
            <div key={rev._id} className="bg-white p-6 rounded-3xl border border-slate-200 shadow-xs space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-slate-100 overflow-hidden shrink-0 border border-slate-200">
                    <img src={rev.productId?.images?.[0] || 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=600'} alt="" className="w-full h-full object-cover" />
                  </div>
                  <div>
                    <div className="font-bold text-xs text-slate-900">{rev.productId?.name || 'Product'}</div>
                    <div className="text-[11px] text-slate-400">Reviewed by {rev.customerName || 'Customer'}</div>
                  </div>
                </div>

                <span className="text-[11px] text-slate-400">
                  {new Date(rev.createdAt).toLocaleDateString()}
                </span>
              </div>

              <div>
                <RatingStars rating={rev.rating} size={16} />
              </div>

              {rev.title && (
                <div className="font-bold text-sm text-slate-900">{rev.title}</div>
              )}

              <p className="text-xs text-slate-600 leading-relaxed bg-slate-50 p-3 rounded-2xl border border-slate-100">
                "{rev.comment}"
              </p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default ShopAdminReviews;

