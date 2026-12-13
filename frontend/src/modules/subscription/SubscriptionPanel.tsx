import { useCallback, useEffect, useState } from 'react';
import {
  CheckCircle2,
  CreditCard,
  Clock,
  Lock,
  Loader2,
  AlertTriangle,
  Sparkles,
  CalendarPlus,
} from 'lucide-react';
import { request } from '../../utils/api';
import { useTranslation } from '../../store';

declare global {
  interface Window {
    Razorpay?: new (options: Record<string, any>) => {
      open: () => void;
    };
  }
}

export interface DairySubscriptionStatus {
  accountStatus: 'ACTIVE' | 'SUSPENDED' | 'TRIAL' | 'EXPIRED';
  statusReason?: string | null;
  daysRemaining: number;
  isTrial: boolean;
  isExpired: boolean;
  isSuspended: boolean;
  isRestricted: boolean;
  supportPhone?: string;
  supportEmail?: string;
  plan?: {
    id: string;
    name: string;
    code: string;
    priceMonthly: number | string;
    priceYearly: number | string;
    maxFarmers: number;
    aiEnabled: boolean;
  } | null;
  subscription?: {
    id: string;
    status: string;
    billingCycle: 'MONTHLY' | 'YEARLY';
    startDate: string;
    endDate: string;
  } | null;
  payments?: Array<{
    id: string;
    amount: number | string;
    currency: string;
    paymentMethod: string;
    referenceNo?: string | null;
    razorpayPaymentId?: string | null;
    verifiedAt?: string | null;
    status: string;
    paidAt: string;
    notes?: string | null;
  }>;
}

interface PlanItem {
  id: string;
  name: string;
  code: string;
  description?: string | null;
  priceMonthly: number | string;
  priceYearly: number | string;
  maxFarmers: number;
  aiEnabled: boolean;
  features?: string[] | null;
}

interface SubscriptionPanelProps {
  isPaywall?: boolean;
  onActivated?: () => void;
}

export function SubscriptionPanel({ isPaywall = false, onActivated }: SubscriptionPanelProps) {
  const { t } = useTranslation();
  const [statusData, setStatusData] = useState<DairySubscriptionStatus | null>(null);
  const [plans, setPlans] = useState<PlanItem[]>([]);
  const [billingCycle, setBillingCycle] = useState<'MONTHLY' | 'YEARLY'>('MONTHLY');
  const [isLoading, setIsLoading] = useState(true);
  const [payingPlanId, setPayingPlanId] = useState<string | null>(null);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const loadData = useCallback(async () => {
    setIsLoading(true);
    try {
      const [statusRes, plansRes] = await Promise.all([
        request<DairySubscriptionStatus>('/subscription/status'),
        request<{ plans: PlanItem[] }>('/subscription/plans'),
      ]);
      setStatusData(statusRes);
      setPlans(plansRes?.plans || []);
    } catch (err: any) {
      setMessage({ type: 'error', text: err?.message || 'Failed to load subscription details' });
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const handlePayWithRazorpay = async (plan: PlanItem, mode: 'NEW' | 'EXTEND' = 'NEW') => {
    setMessage(null);
    if (!window.Razorpay) {
      setMessage({
        type: 'error',
        text: 'Razorpay Checkout script failed to load. Please refresh and try again.',
      });
      return;
    }

    setPayingPlanId(plan.id);
    try {
      const order = await request<{
        orderId: string;
        amountPaise: number;
        currency: string;
        keyId: string;
        plan: { name: string };
        prefill?: { name?: string; contact?: string };
      }>('/subscription/create-order', 'POST', {
        planId: plan.id,
        billingCycle,
        mode,
      });

      const rzp = new window.Razorpay({
        key: order.keyId,
        amount: order.amountPaise,
        currency: order.currency,
        name: 'Smart Dairy',
        description: `${mode === 'EXTEND' ? 'Extend ' : ''}${plan.name} (${billingCycle})`,
        order_id: order.orderId,
        prefill: {
          name: order.prefill?.name || '',
          contact: order.prefill?.contact || '',
        },
        theme: { color: '#0052cc' },
        handler: async (response: {
          razorpay_order_id: string;
          razorpay_payment_id: string;
          razorpay_signature: string;
        }) => {
          try {
            await request('/subscription/verify-payment', 'POST', response);
            setMessage({
              type: 'success',
              text:
                mode === 'EXTEND'
                  ? `Payment verified! Your ${plan.name} plan has been extended.`
                  : `Payment verified! Your ${plan.name} subscription is now active.`,
            });
            await loadData();
            onActivated?.();
          } catch (err: any) {
            setMessage({
              type: 'error',
              text: err?.message || 'Payment signature verification failed.',
            });
          } finally {
            setPayingPlanId(null);
          }
        },
        modal: {
          ondismiss: () => {
            setPayingPlanId(null);
          },
        },
      });

      rzp.open();
    } catch (err: any) {
      setMessage({ type: 'error', text: err?.message || 'Unable to start Razorpay checkout' });
      setPayingPlanId(null);
    }
  };

  if (isLoading) {
    return (
      <div className="py-16 flex flex-col items-center justify-center gap-2 text-gray-500 text-sm">
        <Loader2 className="w-6 h-6 animate-spin text-[#0052cc]" />
        <span>{t('subscription', 'loadingPlans')}</span>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {isPaywall && (
        <div className="p-5 rounded-2xl bg-red-50 border border-red-200 flex items-start gap-3">
          <Lock className="w-6 h-6 text-red-600 shrink-0 mt-0.5" />
          <div>
            <h2 className="text-base font-extrabold text-red-900">
              {t('subscription', 'expiredTitle')}
            </h2>
            <p className="text-xs text-red-800 mt-1">
              {statusData?.statusReason || t('subscription', 'expiredDefaultReason')}
            </p>
          </div>
        </div>
      )}

      {message && (
        <div
          className={`p-3.5 rounded-xl border text-xs font-semibold flex items-center gap-2 ${
            message.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : 'bg-red-50 border-red-200 text-red-800'
          }`}
        >
          {message.type === 'success' ? (
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          ) : (
            <AlertTriangle className="w-4 h-4 text-red-600 shrink-0" />
          )}
          <span>{message.text}</span>
        </div>
      )}

      {/* Current Subscription Summary */}
      <div className="bg-white rounded-xl border border-gray-200 p-5 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold uppercase tracking-wider text-gray-500">
              {t('subscription', 'currentSubscription')}
            </span>
            <span
              className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                statusData?.accountStatus === 'ACTIVE'
                  ? 'bg-emerald-100 text-emerald-800'
                  : statusData?.accountStatus === 'TRIAL'
                  ? 'bg-blue-100 text-blue-800'
                  : 'bg-red-100 text-red-800'
              }`}
            >
              {statusData?.accountStatus || 'TRIAL'}
            </span>
          </div>
          <div className="text-lg font-extrabold text-[#091e42]">
            {statusData?.plan?.name || t('subscription', 'noActivePlan')}
          </div>
          {statusData?.subscription?.endDate && (
            <p className="text-xs text-gray-500">
              {t('subscription', 'validUntil').replace(
                '{date}',
                new Date(statusData.subscription.endDate).toLocaleDateString('en-IN')
              )}
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-3 bg-slate-50 border border-slate-200 rounded-xl px-4 py-3">
            <Clock className="w-5 h-5 text-[#0052cc]" />
            <div>
              <div className="text-[10px] font-bold uppercase text-gray-500">{t('subscription', 'remaining')}</div>
              <div className="text-lg font-black text-[#091e42]">
                {statusData?.daysRemaining ?? 0}{' '}
                {statusData?.daysRemaining === 1
                  ? t('subscription', 'daySingular')
                  : t('subscription', 'dayPlural')}
              </div>
            </div>
          </div>

          {!isPaywall &&
            (statusData?.daysRemaining ?? 0) > 0 &&
            (() => {
              const currentPlanItem = plans.find((p) => p.id === statusData?.plan?.id);
              if (!currentPlanItem) return null;
              return (
                <button
                  type="button"
                  disabled={Boolean(payingPlanId)}
                  onClick={() => void handlePayWithRazorpay(currentPlanItem, 'EXTEND')}
                  className="px-4 py-3 rounded-xl bg-amber-50 hover:bg-amber-100 border border-amber-200 text-amber-900 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
                >
                  <CalendarPlus className="w-4 h-4 text-amber-700" />
                  <span>{t('subscription', 'extendCurrentPlan')}</span>
                </button>
              );
            })()}
        </div>
      </div>

      {/* Billing Cycle Toggle + Plans */}
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="text-sm font-extrabold uppercase tracking-wider text-[#091e42]">
            {t('subscription', 'choosePlan')}
          </h3>
          <div className="inline-flex rounded-xl border border-gray-200 bg-white p-1">
            <button
              type="button"
              onClick={() => setBillingCycle('MONTHLY')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer transition ${
                billingCycle === 'MONTHLY' ? 'bg-[#0052cc] text-white' : 'text-gray-600'
              }`}
            >
              {t('subscription', 'monthly')}
            </button>
            <button
              type="button"
              onClick={() => setBillingCycle('YEARLY')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer transition ${
                billingCycle === 'YEARLY' ? 'bg-[#0052cc] text-white' : 'text-gray-600'
              }`}
            >
              {t('subscription', 'yearly')}
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {plans.map((plan) => {
            const price =
              billingCycle === 'YEARLY' ? Number(plan.priceYearly) : Number(plan.priceMonthly);
            const isPaying = payingPlanId === plan.id;
            const isCurrentActivePlan =
              !isPaywall &&
              (statusData?.daysRemaining ?? 0) > 0 &&
              statusData?.plan?.id === plan.id;
            return (
              <div
                key={plan.id}
                className="bg-white rounded-2xl border border-gray-200 p-5 shadow-2xs flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="px-2.5 py-0.5 rounded-md bg-blue-50 text-[#0052cc] font-mono font-bold text-[11px]">
                      {plan.code}
                    </span>
                    {plan.aiEnabled && (
                      <span className="px-2 py-0.5 rounded-full bg-purple-100 text-purple-800 text-[10px] font-bold inline-flex items-center gap-1">
                        <Sparkles className="w-3 h-3" /> {t('subscription', 'aiIncluded')}
                      </span>
                    )}
                  </div>
                  <h4 className="text-base font-extrabold text-[#091e42]">{plan.name}</h4>
                  {plan.description && (
                    <p className="text-xs text-gray-500 mt-1">{plan.description}</p>
                  )}

                  <div className="mt-4 flex items-baseline gap-1.5">
                    <span className="text-2xl font-black text-[#091e42]">
                      ₹{price.toLocaleString('en-IN')}
                    </span>
                    <span className="text-xs text-gray-500">
                      {billingCycle === 'YEARLY' ? t('subscription', 'perYear') : t('subscription', 'perMonth')}
                    </span>
                  </div>

                  <ul className="mt-4 pt-3 border-t border-gray-100 space-y-1.5 text-xs text-gray-700">
                    <li className="flex items-center gap-1.5">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                      {t('subscription', 'upToFarmers').replace('{count}', String(plan.maxFarmers))}
                    </li>
                    {(plan.features || []).map((f, i) => (
                      <li key={i} className="flex items-center gap-1.5">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                        <span>{f}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <button
                  type="button"
                  disabled={Boolean(payingPlanId)}
                  onClick={() =>
                    void handlePayWithRazorpay(plan, isCurrentActivePlan ? 'EXTEND' : 'NEW')
                  }
                  className="mt-5 w-full py-2.5 rounded-xl bg-[#0052cc] hover:bg-[#0747a6] disabled:bg-blue-300 text-white text-xs font-bold transition cursor-pointer flex items-center justify-center gap-2"
                >
                  {isPaying ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>{t('subscription', 'openingRazorpay')}</span>
                    </>
                  ) : (
                    <>
                      <CreditCard className="w-4 h-4" />
                      <span>
                        {isCurrentActivePlan
                          ? t('subscription', 'extendPlanPay').replace('{amount}', price.toLocaleString('en-IN'))
                          : t('subscription', 'payWithRazorpay').replace('{amount}', price.toLocaleString('en-IN'))}
                      </span>
                    </>
                  )}
                </button>
              </div>
            );
          })}
        </div>
      </div>

      {/* Payment History */}
      {(statusData?.payments || []).length > 0 && (
        <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
          <div className="px-5 py-3 border-b border-gray-200 bg-gray-50/70 text-xs font-extrabold uppercase tracking-wider text-[#091e42]">
            {t('subscription', 'paymentHistory')}
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-gray-200 text-gray-500 text-[10px] uppercase">
                  <th className="py-2.5 px-4">{t('subscription', 'colDate')}</th>
                  <th className="py-2.5 px-4">{t('subscription', 'colDetails')}</th>
                  <th className="py-2.5 px-4">{t('subscription', 'colPaymentId')}</th>
                  <th className="py-2.5 px-4 text-right">{t('subscription', 'colAmount')}</th>
                  <th className="py-2.5 px-4">{t('subscription', 'colStatus')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {(statusData?.payments || []).map((p) => (
                  <tr key={p.id}>
                    <td className="py-2.5 px-4 font-mono text-gray-600">
                      {new Date(p.paidAt).toLocaleDateString('en-IN')}
                    </td>
                    <td className="py-2.5 px-4 font-medium text-[#091e42]">
                      {p.notes || p.paymentMethod}
                    </td>
                    <td className="py-2.5 px-4 font-mono text-gray-500">
                      {p.razorpayPaymentId || p.referenceNo || '—'}
                    </td>
                    <td className="py-2.5 px-4 text-right font-mono font-bold text-[#091e42]">
                      ₹{Number(p.amount).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                    </td>
                    <td className="py-2.5 px-4">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          p.status === 'PAID'
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-amber-100 text-amber-800'
                        }`}
                      >
                        {p.status}
                        {p.verifiedAt ? ` · ${t('subscription', 'verified')}` : ''}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
