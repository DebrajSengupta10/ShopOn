import React from 'react';

const Badge = ({ status = 'pending', text, size = 'sm' }) => {
  const norm = (status || '').toLowerCase();

  let styles = 'bg-slate-100 text-slate-700 border-slate-200';

  if (['active', 'delivered', 'completed', 'paid'].includes(norm)) {
    styles = 'bg-emerald-50 text-emerald-700 border-emerald-200';
  } else if (['pending', 'processing', 'packed', 'confirmed'].includes(norm)) {
    styles = 'bg-amber-50 text-amber-700 border-amber-200';
  } else if (['shipped'].includes(norm)) {
    styles = 'bg-blue-50 text-blue-700 border-blue-200';
  } else if (['cancelled', 'rejected', 'failed', 'inactive', 'suspended', 'incomplete', 'incomplete_payment'].includes(norm)) {
    styles = 'bg-rose-50 text-rose-700 border-rose-200 font-semibold';
  }

  const sizeClasses = size === 'xs' ? 'px-1.5 py-0.5 text-[10px]' : 'px-2.5 py-1 text-xs';

  const displayText = text || (norm === 'incomplete_payment' ? 'Incomplete Payment' : status.replace(/_/g, ' '));

  return (
    <span className={`inline-flex items-center font-medium rounded-full border capitalize ${styles} ${sizeClasses}`}>
      <span className="w-1.5 h-1.5 rounded-full mr-1.5 bg-current opacity-70"></span>
      {displayText}
    </span>
  );
};

export default Badge;

