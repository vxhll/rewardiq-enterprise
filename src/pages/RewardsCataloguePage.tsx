import React, { useMemo, useState } from 'react';
import { CheckCircle2, Pencil, Plus, Search, Trash2, X } from 'lucide-react';
import { ResilientImage } from '../components/ResilientImage';
import { useRewardIQ } from '../context/RewardIQContext';
import type { RedemptionReceipt } from '../context/RewardIQContext';
import type { RewardCategory, RewardItem } from '../types';
import { formatInr, formatPoints } from '../utils/format';

const CATEGORIES = [
  'all',
  'Gift Cards',
  'Shopping Vouchers',
  'Travel Rewards',
  'Food Vouchers',
  'Lifestyle Rewards',
] as const;

const REWARD_CATEGORIES: RewardCategory[] = [
  'Gift Cards',
  'Shopping Vouchers',
  'Travel Rewards',
  'Food Vouchers',
  'Lifestyle Rewards',
];

export function RewardsCataloguePage() {
  const {
    rewards,
    employees,
    campaigns,
    redeemReward,
    createReward,
    updateReward,
    deleteReward,
  } = useRewardIQ();

  const [activeCategory, setActiveCategory] = useState<string>('all');
  const [availabilityFilter, setAvailabilityFilter] = useState<'all' | 'available' | 'unavailable'>('all');
  const [search, setSearch] = useState('');

  // Redemption modal + transactional receipt
  const [selectedReward, setSelectedReward] = useState<RewardItem | null>(null);
  const [redeemEmpId, setRedeemEmpId] = useState(employees[0]?.id ?? 'EMP-1042');
  const [redeemEmpSearch, setRedeemEmpSearch] = useState('');
  const [redeemCampaignId, setRedeemCampaignId] = useState('');
  const [redeemError, setRedeemError] = useState<string | null>(null);
  const [redeeming, setRedeeming] = useState(false);
  const [receipt, setReceipt] = useState<RedemptionReceipt | null>(null);

  const filteredRedeemEmployees = useMemo(() => {
    const q = redeemEmpSearch.trim().toLowerCase();
    if (!q) return employees;
    return employees.filter(
      (e) =>
        e.name.toLowerCase().includes(q) ||
        e.id.toLowerCase().includes(q) ||
        e.department.toLowerCase().includes(q)
    );
  }, [employees, redeemEmpSearch]);

  // Add / Edit Reward modal
  const [editMode, setEditMode] = useState<'create' | 'edit' | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [rewardForm, setRewardForm] = useState({
    title: '',
    category: 'Gift Cards' as RewardCategory,
    description: '',
    points: '2500',
    valueInr: '2500',
    stockQuantity: '100',
    isAvailable: true,
    imageUrl: '',
    badge: '',
  });

  const filteredRewards = useMemo(() => {
    const q = search.trim().toLowerCase();
    return rewards.filter((r) => {
      const matchCat = activeCategory === 'all' || r.category === activeCategory;
      const inStock = r.isAvailable && r.stockQuantity > 0;
      const matchAvail =
        availabilityFilter === 'all' ||
        (availabilityFilter === 'available' && inStock) ||
        (availabilityFilter === 'unavailable' && !inStock);
      const matchQ =
        !q ||
        r.title.toLowerCase().includes(q) ||
        r.category.toLowerCase().includes(q) ||
        r.description.toLowerCase().includes(q) ||
        r.searchKeywords.includes(q);
      return matchCat && matchAvail && matchQ;
    });
  }, [rewards, activeCategory, availabilityFilter, search]);

  const openRedeemModal = (item: RewardItem) => {
    setSelectedReward(item);
    setRedeemEmpSearch('');
    setRedeemEmpId(employees.find((e) => e.status === 'Active')?.id ?? employees[0]?.id ?? 'EMP-1042');
    setRedeemCampaignId(campaigns.find((c) => c.status === 'Active')?.id ?? '');
    setRedeemError(null);
    setReceipt(null);
  };

  const handleConfirmRedeem = async () => {
    if (!selectedReward) return;
    setRedeeming(true);
    setRedeemError(null);
    const res = await redeemReward(selectedReward.id, redeemEmpId, redeemCampaignId || null);
    setRedeeming(false);
    if (!res.ok) {
      setRedeemError(res.error ?? 'Unable to complete redemption.');
      return;
    }
    if (res.receipt) {
      setReceipt(res.receipt);
    } else {
      setSelectedReward(null);
    }
  };

  const openCreateModal = () => {
    setFormError(null);
    setEditingId(null);
    setRewardForm({
      title: '',
      category: 'Gift Cards',
      description: '',
      points: '2500',
      valueInr: '2500',
      stockQuantity: '100',
      isAvailable: true,
      imageUrl: '',
      badge: '',
    });
    setEditMode('create');
  };

  const openEditModal = (item: RewardItem) => {
    setFormError(null);
    setEditingId(item.id);
    setRewardForm({
      title: item.title,
      category: item.category,
      description: item.description,
      points: String(item.points),
      valueInr: String(item.valueInr),
      stockQuantity: String(item.stockQuantity),
      isAvailable: item.isAvailable,
      imageUrl: item.imageUrl,
      badge: item.badge ?? '',
    });
    setEditMode('edit');
  };

  const handleSaveReward = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setSaving(true);
    try {
      const payload = {
        title: rewardForm.title,
        category: rewardForm.category,
        description: rewardForm.description,
        points: parseInt(rewardForm.points, 10),
        valueInr: parseInt(rewardForm.valueInr, 10),
        stockQuantity: parseInt(rewardForm.stockQuantity, 10),
        isAvailable: rewardForm.isAvailable,
        imageUrl: rewardForm.imageUrl.trim(),
        badge: rewardForm.badge.trim() || undefined,
      };
      if (editMode === 'create') {
        await createReward(payload);
      } else if (editMode === 'edit' && editingId) {
        await updateReward(editingId, { ...payload, badge: rewardForm.badge.trim() || null });
      }
      setEditMode(null);
    } catch (err: unknown) {
      setFormError(err instanceof Error ? err.message : 'Unable to save reward.');
    } finally {
      setSaving(false);
    }
  };

  const selectedEmployee = employees.find((e) => e.id === redeemEmpId);

  return (
    <>
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-[24px] leading-8 font-semibold tracking-tight text-light-on-surface">
            Rewards Catalogue
          </h1>
          <p className="text-[14px] text-light-on-surface-variant">
            Curated enterprise marketplace with stock control, availability management, and ACID transactional redemptions.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <div className="relative w-full sm:w-64">
            <Search
              className="w-[18px] h-[18px] text-light-outline absolute left-3 top-2.5 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search rewards..."
              className="w-full pl-9 pr-4 py-1.5 rounded-lg border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface placeholder:text-light-outline text-[14px] focus:outline-none focus:border-light-primary focus:ring-1 focus:ring-light-primary"
            />
          </div>
          <select
            value={availabilityFilter}
            onChange={(e) => setAvailabilityFilter(e.target.value as 'all' | 'available' | 'unavailable')}
            aria-label="Filter by availability"
            className="px-3 py-1.5 rounded-lg border border-light-outline-variant bg-light-surface-container-lowest text-[14px] text-light-on-surface"
          >
            <option value="all">All Stock</option>
            <option value="available">Available Only</option>
            <option value="unavailable">Unavailable / Out</option>
          </select>
          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-light-primary text-light-on-primary hover:opacity-95 text-[14px] font-medium transition-opacity shadow-sm whitespace-nowrap"
          >
            <Plus className="w-[18px] h-[18px]" aria-hidden="true" />
            <span>Add Reward</span>
          </button>
        </div>
      </div>

      {/* Category Filter Chips */}
      <div className="flex flex-wrap items-center gap-2" role="tablist" aria-label="Reward categories">
        {CATEGORIES.map((cat) => {
          const active = activeCategory === cat;
          const label = cat === 'all' ? `All Rewards (${rewards.length})` : cat;
          return (
            <button
              key={cat}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setActiveCategory(cat)}
              className={`px-4 py-1.5 rounded-full text-[12px] font-medium transition-colors whitespace-nowrap ${
                active
                  ? 'bg-light-primary text-light-on-primary'
                  : 'bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface-variant hover:bg-light-surface-container-low'
              }`}
            >
              {label}
            </button>
          );
        })}
      </div>

      {/* Visual Marketplace Grid */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 items-stretch">
        {filteredRewards.map((item) => {
          const canRedeem = item.isAvailable && item.stockQuantity > 0;
          return (
            <article
              key={item.id}
              className={`bg-light-surface-container-lowest border border-light-outline-variant rounded-xl overflow-hidden shadow-sm flex flex-col justify-between ${
                !canRedeem ? 'opacity-75' : ''
              }`}
            >
              <div>
                <div className="relative h-44 bg-light-surface-container-low">
                  <ResilientImage
                    src={item.imageUrl}
                    alt={item.title}
                    fallbackType="reward"
                    fallbackLabel={item.title}
                    className="w-full h-full object-cover"
                  />
                  {item.badge && (
                    <span className="absolute top-3 left-3 px-2 py-0.5 rounded-full bg-light-secondary text-light-on-secondary text-[11px] font-semibold">
                      {item.badge}
                    </span>
                  )}
                  <div className="absolute top-3 right-3 flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => openEditModal(item)}
                      aria-label={`Edit ${item.title}`}
                      className="p-1.5 rounded-lg bg-light-surface-container-lowest/90 text-light-on-surface hover:bg-light-surface-container-lowest shadow-sm"
                    >
                      <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => void deleteReward(item.id)}
                      aria-label={`Remove or archive ${item.title}`}
                      className="p-1.5 rounded-lg bg-light-surface-container-lowest/90 text-light-error hover:bg-light-error-container shadow-sm"
                    >
                      <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </div>
                <div className="p-6 flex flex-col gap-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-semibold text-light-primary">{item.category}</span>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-semibold tabular-nums ${
                        canRedeem
                          ? 'bg-light-success-container text-light-on-success-container'
                          : 'bg-light-error-container text-light-on-error-container'
                      }`}
                    >
                      {canRedeem ? `${item.stockQuantity} in stock` : 'Unavailable'}
                    </span>
                  </div>
                  <h2 className="text-[16px] font-semibold text-light-on-surface">{item.title}</h2>
                  <p className="text-[12px] text-light-on-surface-variant">{item.description}</p>
                </div>
              </div>
              <div className="px-6 py-4 border-t border-light-outline-variant flex items-center justify-between gap-2">
                <div>
                  <p className="text-[14px] font-medium text-light-on-surface tabular-nums">
                    {formatPoints(item.points)}
                  </p>
                  <p className="text-[12px] text-light-outline tabular-nums">
                    Value: {formatInr(item.valueInr)} · {item.redemptionCount ?? 0} redeemed
                  </p>
                </div>
                <button
                  type="button"
                  disabled={!canRedeem}
                  onClick={() => openRedeemModal(item)}
                  className="px-4 py-1.5 rounded-lg bg-light-primary text-light-on-primary text-[12px] font-medium hover:opacity-95 disabled:opacity-50 whitespace-nowrap"
                >
                  {canRedeem ? 'Redeem' : 'Unavailable'}
                </button>
              </div>
            </article>
          );
        })}
      </section>

      {filteredRewards.length === 0 && (
        <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded-xl p-8 text-center">
          <p className="text-[16px] font-semibold text-light-on-surface">
            No matching rewards found
          </p>
          <p className="text-[14px] text-light-on-surface-variant mt-1">
            Try clearing your search or choosing another category.
          </p>
          <button
            type="button"
            onClick={() => {
              setActiveCategory('all');
              setAvailabilityFilter('all');
              setSearch('');
            }}
            className="mt-3 px-4 py-1.5 rounded-lg border border-light-outline-variant text-[12px] font-medium text-light-on-surface hover:bg-light-surface-container-low"
          >
            Reset Filters
          </button>
        </div>
      )}

      {/* Transactional Redemption Modal */}
      {selectedReward && (
        <div className="fixed inset-0 z-50 bg-sidebar-bg/50 flex items-center justify-center p-4">
          <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded-xl p-6 max-w-md w-full shadow-xl flex flex-col gap-4">
            <div className="flex items-center justify-between">
              <h2 className="text-[18px] font-semibold text-light-on-surface">
                {receipt ? 'Redemption Confirmed' : 'Confirm Reward Redemption'}
              </h2>
              <button
                type="button"
                onClick={() => {
                  setSelectedReward(null);
                  setReceipt(null);
                }}
                aria-label="Close modal"
                className="text-light-outline hover:text-light-on-surface p-1"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>

            {receipt ? (
              <div className="flex flex-col gap-3">
                <div className="p-4 rounded-lg bg-light-success-container/60 border border-light-success/20 flex items-start gap-3">
                  <CheckCircle2 className="w-5 h-5 text-light-success shrink-0 mt-0.5" aria-hidden="true" />
                  <div className="text-[13px] text-light-on-surface">
                    <p className="font-semibold">{receipt.rewardTitle}</p>
                    <p className="text-light-on-surface-variant mt-0.5">
                      Redeemed for <strong>{receipt.employeeName}</strong> ({formatPoints(receipt.pointsUsed)})
                    </p>
                  </div>
                </div>
                <div className="p-3.5 rounded-lg bg-light-surface border border-light-outline-variant text-[12px] flex flex-col gap-1.5 tabular-nums">
                  <div className="flex justify-between">
                    <span className="text-light-on-surface-variant">Transaction ID</span>
                    <span className="font-mono text-light-on-surface">{receipt.transactionId}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-light-on-surface-variant">Monetary Value</span>
                    <span className="font-semibold text-light-on-surface">{formatInr(receipt.valueInr)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-light-on-surface-variant">Updated Balance</span>
                    <span className="font-semibold text-light-primary">{formatPoints(receipt.balanceAfter)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-light-on-surface-variant">Status</span>
                    <span className="font-semibold text-light-success">{receipt.status}</span>
                  </div>
                </div>
                <div className="flex justify-end pt-2">
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedReward(null);
                      setReceipt(null);
                    }}
                    className="px-4 py-1.5 rounded-lg bg-light-primary text-light-on-primary text-[12px] font-medium"
                  >
                    Done
                  </button>
                </div>
              </div>
            ) : (
              <>
                <p className="text-[14px] text-light-on-surface-variant">
                  Redeem <strong className="text-light-on-surface">{selectedReward.title}</strong> for{' '}
                  <strong className="text-light-primary tabular-nums">
                    {formatPoints(selectedReward.points)}
                  </strong>{' '}
                  ({formatInr(selectedReward.valueInr)})?
                </p>
                <div className="flex flex-col gap-1.5">
                  <span className="text-[12px] font-medium text-light-on-surface">
                    Redeeming Employee ({filteredRedeemEmployees.length} of {employees.length})
                  </span>
                  <input
                    type="search"
                    value={redeemEmpSearch}
                    onChange={(e) => {
                      const nextQ = e.target.value;
                      setRedeemEmpSearch(nextQ);
                      const q = nextQ.trim().toLowerCase();
                      if (q) {
                        const first = employees.find(
                          (emp) =>
                            emp.name.toLowerCase().includes(q) ||
                            emp.id.toLowerCase().includes(q) ||
                            emp.department.toLowerCase().includes(q)
                        );
                        if (first) setRedeemEmpId(first.id);
                      }
                    }}
                    placeholder="Search employee by name, ID, or department..."
                    className="px-3 py-1.5 rounded-lg border border-light-outline-variant bg-light-surface text-[12px]"
                  />
                  <select
                    value={redeemEmpId}
                    onChange={(e) => {
                      setRedeemEmpId(e.target.value);
                      setRedeemError(null);
                    }}
                    className="px-3 py-2 rounded-lg border border-light-outline-variant bg-light-surface text-[14px]"
                  >
                    {filteredRedeemEmployees.map((emp) => (
                      <option key={emp.id} value={emp.id}>
                        {emp.name} ({emp.id}, {formatPoints(emp.availablePoints)}) — {emp.status}
                      </option>
                    ))}
                  </select>
                </div>
                <label className="flex flex-col gap-1">
                  <span className="text-[12px] font-medium text-light-on-surface">
                    Attribute to Campaign (optional)
                  </span>
                  <select
                    value={redeemCampaignId}
                    onChange={(e) => setRedeemCampaignId(e.target.value)}
                    className="px-3 py-2 rounded-lg border border-light-outline-variant bg-light-surface text-[14px]"
                  >
                    <option value="">No specific campaign</option>
                    {campaigns.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </label>
                {selectedEmployee && (
                  <p className="text-[12px] text-light-on-surface-variant tabular-nums">
                    Balance after redemption:{' '}
                    <strong
                      className={
                        selectedEmployee.availablePoints >= selectedReward.points
                          ? 'text-light-primary'
                          : 'text-light-error'
                      }
                    >
                      {formatPoints(selectedEmployee.availablePoints - selectedReward.points)}
                    </strong>
                  </p>
                )}
                {redeemError && (
                  <p className="text-[12px] text-light-error bg-light-error-container px-3 py-2 rounded-lg">
                    {redeemError}
                  </p>
                )}
                <div className="flex items-center justify-end gap-2 pt-3 border-t border-light-outline-variant">
                  <button
                    type="button"
                    onClick={() => setSelectedReward(null)}
                    className="px-4 py-1.5 rounded-lg border border-light-outline-variant text-[12px] font-medium text-light-on-surface hover:bg-light-surface-container-low"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    disabled={redeeming}
                    onClick={handleConfirmRedeem}
                    className="px-4 py-1.5 rounded-lg bg-light-primary text-light-on-primary text-[12px] font-medium hover:opacity-95 disabled:opacity-60"
                  >
                    {redeeming ? 'Processing...' : 'Confirm Redemption'}
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {/* Add / Edit Reward Modal */}
      {editMode && (
        <div className="fixed inset-0 z-50 bg-sidebar-bg/50 flex items-center justify-center p-4">
          <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded-xl p-6 max-w-lg w-full shadow-xl flex flex-col gap-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <h2 className="text-[18px] font-semibold text-light-on-surface">
                {editMode === 'create' ? 'Add New Reward' : 'Edit Reward'}
              </h2>
              <button
                type="button"
                onClick={() => setEditMode(null)}
                aria-label="Close modal"
                className="text-light-outline hover:text-light-on-surface p-1"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>
            {formError && (
              <p className="text-[12px] text-light-error bg-light-error-container px-3 py-2 rounded-lg">
                {formError}
              </p>
            )}
            <form onSubmit={handleSaveReward} className="flex flex-col gap-3.5">
              <label className="flex flex-col gap-1">
                <span className="text-[12px] font-medium text-light-on-surface">Reward Title</span>
                <input
                  type="text"
                  required
                  value={rewardForm.title}
                  onChange={(e) => setRewardForm({ ...rewardForm, title: e.target.value })}
                  placeholder="e.g. Bose QuietComfort Headphones"
                  className="px-3 py-2 rounded-lg border border-light-outline-variant bg-light-surface text-[14px]"
                />
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="flex flex-col gap-1">
                  <span className="text-[12px] font-medium text-light-on-surface">Category</span>
                  <select
                    value={rewardForm.category}
                    onChange={(e) =>
                      setRewardForm({ ...rewardForm, category: e.target.value as RewardCategory })
                    }
                    className="px-3 py-2 rounded-lg border border-light-outline-variant bg-light-surface text-[14px]"
                  >
                    {REWARD_CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="flex flex-col gap-1">
                  <span className="text-[12px] font-medium text-light-on-surface">
                    Badge Label (optional)
                  </span>
                  <input
                    type="text"
                    value={rewardForm.badge}
                    onChange={(e) => setRewardForm({ ...rewardForm, badge: e.target.value })}
                    placeholder="e.g. Employee Favourite"
                    className="px-3 py-2 rounded-lg border border-light-outline-variant bg-light-surface text-[14px]"
                  />
                </label>
              </div>
              <label className="flex flex-col gap-1">
                <span className="text-[12px] font-medium text-light-on-surface">Description</span>
                <textarea
                  rows={2}
                  required
                  value={rewardForm.description}
                  onChange={(e) => setRewardForm({ ...rewardForm, description: e.target.value })}
                  className="px-3 py-2 rounded-lg border border-light-outline-variant bg-light-surface text-[14px]"
                />
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <label className="flex flex-col gap-1">
                  <span className="text-[12px] font-medium text-light-on-surface">Required Points</span>
                  <input
                    type="number"
                    min={100}
                    required
                    value={rewardForm.points}
                    onChange={(e) => setRewardForm({ ...rewardForm, points: e.target.value })}
                    className="px-3 py-2 rounded-lg border border-light-outline-variant bg-light-surface text-[14px] tabular-nums"
                  />
                </label>
                <label className="flex flex-col gap-1">
                  <span className="text-[12px] font-medium text-light-on-surface">Value (₹ INR)</span>
                  <input
                    type="number"
                    min={100}
                    required
                    value={rewardForm.valueInr}
                    onChange={(e) => setRewardForm({ ...rewardForm, valueInr: e.target.value })}
                    className="px-3 py-2 rounded-lg border border-light-outline-variant bg-light-surface text-[14px] tabular-nums"
                  />
                </label>
                <label className="flex flex-col gap-1">
                  <span className="text-[12px] font-medium text-light-on-surface">Stock Qty</span>
                  <input
                    type="number"
                    min={0}
                    required
                    value={rewardForm.stockQuantity}
                    onChange={(e) => setRewardForm({ ...rewardForm, stockQuantity: e.target.value })}
                    className="px-3 py-2 rounded-lg border border-light-outline-variant bg-light-surface text-[14px] tabular-nums"
                  />
                </label>
              </div>
              <label className="flex flex-col gap-1">
                <span className="text-[12px] font-medium text-light-on-surface">
                  Image URL (https:// optional)
                </span>
                <input
                  type="url"
                  value={rewardForm.imageUrl}
                  onChange={(e) => setRewardForm({ ...rewardForm, imageUrl: e.target.value })}
                  placeholder="https://..."
                  className="px-3 py-2 rounded-lg border border-light-outline-variant bg-light-surface text-[14px]"
                />
              </label>
              <label className="flex items-center justify-between py-1 cursor-pointer">
                <span className="text-[13px] font-medium text-light-on-surface">
                  Available for employee redemption
                </span>
                <input
                  type="checkbox"
                  checked={rewardForm.isAvailable}
                  onChange={(e) => setRewardForm({ ...rewardForm, isAvailable: e.target.checked })}
                  className="w-4 h-4 accent-[#00685F]"
                />
              </label>
              <div className="flex items-center justify-end gap-2 pt-3 border-t border-light-outline-variant">
                <button
                  type="button"
                  onClick={() => setEditMode(null)}
                  className="px-4 py-1.5 rounded-lg border border-light-outline-variant text-[12px] font-medium text-light-on-surface"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-4 py-1.5 rounded-lg bg-light-primary text-light-on-primary text-[12px] font-medium hover:opacity-95 disabled:opacity-60"
                >
                  {saving ? 'Saving...' : editMode === 'create' ? 'Add Reward' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
