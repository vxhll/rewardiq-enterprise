import React, { useEffect, useMemo, useState } from 'react';
import { Pencil, Plus, Trash2, X } from 'lucide-react';
import { useRewardIQ } from '../context/RewardIQContext';
import { ALL_DEPARTMENTS } from '../types';
import type { Campaign, CampaignStatus } from '../types';
import { formatInr, formatNumber } from '../utils/format';

export function CampaignsPage() {
  const {
    campaigns,
    overview,
    openCreateCampaignModal,
    setOpenCreateCampaignModal,
    createCampaign,
    updateCampaign,
    deleteCampaign,
  } = useRewardIQ();

  const [statusFilter, setStatusFilter] = useState('all');
  const [modalMode, setModalMode] = useState<'create' | 'edit' | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deletingCamp, setDeletingCamp] = useState<Campaign | null>(null);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const [form, setForm] = useState({
    name: '',
    budget: '500000',
    department: 'All Employees',
    description: '',
    startDate: '2027-01-01',
    endDate: '2027-03-31',
    status: 'Active' as CampaignStatus,
  });

  useEffect(() => {
    if (openCreateCampaignModal) {
      openCreate();
      setOpenCreateCampaignModal(false);
    }
  }, [openCreateCampaignModal, setOpenCreateCampaignModal]);

  const openCreate = () => {
    setFormError(null);
    setEditingId(null);
    setForm({
      name: '',
      budget: '500000',
      department: 'All Employees',
      description: '',
      startDate: '2027-01-01',
      endDate: '2027-03-31',
      status: 'Active',
    });
    setModalMode('create');
  };

  const openEdit = (camp: Campaign) => {
    setFormError(null);
    setEditingId(camp.id);
    setForm({
      name: camp.name,
      budget: String(camp.budget),
      department: camp.department,
      description: camp.description ?? '',
      startDate: camp.startDate,
      endDate: camp.endDate,
      status: camp.status,
    });
    setModalMode('edit');
  };

  const filteredCampaigns = useMemo(() => {
    if (statusFilter === 'all') return campaigns;
    return campaigns.filter((c) => c.status === statusFilter);
  }, [campaigns, statusFilter]);

  const totalBudget = overview?.kpis.totalCampaignBudget ?? campaigns.reduce((s, c) => s + c.budget, 0);
  const totalSpent = overview?.kpis.totalCampaignExpenditure ?? campaigns.reduce((s, c) => s + c.spent, 0);
  const totalRemaining = Math.max(0, totalBudget - totalSpent);
  const budgetUtilisationPct = totalBudget > 0 ? Number(((totalSpent / totalBudget) * 100).toFixed(1)) : 0;
  const activeCampaignsCount =
    overview?.kpis.activeCampaigns ?? campaigns.filter((c) => c.status === 'Active' || c.status === 'Near Cap').length;
  const totalRedemptions = overview?.kpis.totalRedemptions ?? campaigns.reduce((s, c) => s + c.redemptions, 0);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const numericBudget = parseInt(form.budget, 10);
    if (!form.name.trim() || !Number.isFinite(numericBudget) || numericBudget < 10000) {
      setFormError('Budget must be at least ₹10,000.');
      return;
    }
    setFormError(null);
    setSaving(true);
    try {
      if (modalMode === 'create') {
        await createCampaign({
          name: form.name,
          budget: numericBudget,
          department: form.department,
          description: form.description,
          startDate: form.startDate,
          endDate: form.endDate,
        });
      } else if (modalMode === 'edit' && editingId) {
        await updateCampaign(editingId, {
          name: form.name,
          budget: numericBudget,
          department: form.department,
          description: form.description,
          startDate: form.startDate,
          endDate: form.endDate,
          status: form.status,
        });
      }
      setModalMode(null);
    } catch (err: unknown) {
      setFormError(err instanceof Error ? err.message : 'Unable to save campaign.');
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deletingCamp) return;
    setSaving(true);
    try {
      await deleteCampaign(deletingCamp.id);
      setDeletingCamp(null);
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-[24px] leading-8 font-semibold tracking-tight text-light-on-surface">
            Campaign Management
          </h1>
          <p className="text-[14px] text-light-on-surface-variant">
            Track incentive budgets, redemption velocity, participation, and campaign ROI across departments.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-light-primary text-light-on-primary hover:opacity-95 text-[14px] font-medium transition-opacity shadow-sm whitespace-nowrap shrink-0"
        >
          <Plus className="w-[18px] h-[18px]" aria-hidden="true" />
          <span>Create Campaign</span>
        </button>
      </div>

      {/* Campaign Analytics Summary Strip */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <article className="bg-light-surface-container-lowest border border-light-outline-variant rounded-xl p-6 shadow-sm">
          <p className="text-[12px] font-medium text-light-on-surface-variant">
            Total Allocated Budget
          </p>
          <p className="text-[24px] leading-8 font-semibold text-light-on-surface tabular-nums mt-1">
            {formatInr(totalBudget)}
          </p>
          <p className="text-[12px] text-light-outline mt-1">
            Across {activeCampaignsCount} active campaigns
          </p>
        </article>
        <article className="bg-light-surface-container-lowest border border-light-outline-variant rounded-xl p-6 shadow-sm">
          <p className="text-[12px] font-medium text-light-on-surface-variant">Amount Spent</p>
          <p className="text-[24px] leading-8 font-semibold text-light-on-surface tabular-nums mt-1">
            {formatInr(totalSpent)}
          </p>
          <p className="text-[12px] text-light-success mt-1 tabular-nums">
            {budgetUtilisationPct.toFixed(1)}% utilised
          </p>
        </article>
        <article className="bg-light-surface-container-lowest border border-light-outline-variant rounded-xl p-6 shadow-sm">
          <p className="text-[12px] font-medium text-light-on-surface-variant">Remaining Budget</p>
          <p className="text-[24px] leading-8 font-semibold text-light-primary tabular-nums mt-1">
            {formatInr(totalRemaining)}
          </p>
          <p className="text-[12px] text-light-outline mt-1">Available for upcoming awards</p>
        </article>
        <article className="bg-light-surface-container-lowest border border-light-outline-variant rounded-xl p-6 shadow-sm">
          <p className="text-[12px] font-medium text-light-on-surface-variant">Total Redemptions</p>
          <p className="text-[24px] leading-8 font-semibold text-light-on-surface tabular-nums mt-1">
            {formatNumber(totalRedemptions)}
          </p>
          <p className="text-[12px] text-light-secondary mt-1 tabular-nums">
            {campaigns.reduce((acc, c) => acc + c.participantsCount, 0)} participants engaged
          </p>
        </article>
      </section>

      {/* Campaigns Table */}
      <section className="bg-light-surface-container-lowest border border-light-outline-variant rounded-xl shadow-sm overflow-hidden">
        <div className="p-6 border-b border-light-outline-variant flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <h2 className="text-[16px] font-semibold text-light-on-surface">
            All Incentive Campaigns
          </h2>
          <div className="flex items-center gap-2">
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              aria-label="Filter by status"
              className="px-3 py-1.5 rounded-lg border border-light-outline-variant bg-light-surface text-[14px]"
            >
              <option value="all">All Statuses</option>
              <option value="Active">Active</option>
              <option value="Near Cap">Near Cap</option>
              <option value="Scheduled">Scheduled</option>
              <option value="Paused">Paused</option>
              <option value="Completed">Completed</option>
            </select>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead className="bg-light-surface-container-low border-b border-light-outline-variant">
              <tr>
                <th scope="col" className="px-4 py-2.5 text-[12px] font-medium text-light-on-surface-variant">
                  Campaign Name
                </th>
                <th scope="col" className="px-4 py-2.5 text-[12px] font-medium text-light-on-surface-variant">
                  Budget
                </th>
                <th scope="col" className="px-4 py-2.5 text-[12px] font-medium text-light-on-surface-variant">
                  Amount Spent
                </th>
                <th scope="col" className="px-4 py-2.5 text-[12px] font-medium text-light-on-surface-variant">
                  Remaining
                </th>
                <th scope="col" className="px-4 py-2.5 text-[12px] font-medium text-light-on-surface-variant">
                  Participants / Red.
                </th>
                <th scope="col" className="px-4 py-2.5 text-[12px] font-medium text-light-on-surface-variant">
                  Utilisation
                </th>
                <th scope="col" className="px-4 py-2.5 text-[12px] font-medium text-light-on-surface-variant">
                  Status
                </th>
                <th scope="col" className="px-4 py-2.5 text-[12px] font-medium text-light-on-surface-variant text-right">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-light-outline-variant">
              {filteredCampaigns.map((camp) => {
                const remaining = Math.max(0, camp.budget - camp.spent);
                const pct = camp.budget > 0 ? (camp.spent / camp.budget) * 100 : 0;
                const barColor =
                  camp.status === 'Near Cap'
                    ? 'bg-light-warning'
                    : camp.status === 'Scheduled' || camp.status === 'Paused'
                    ? 'bg-light-outline'
                    : 'bg-brand-teal';
                const remainingColor =
                  camp.status === 'Near Cap' ? 'text-light-warning' : 'text-light-primary';
                const pillClass =
                  camp.status === 'Active'
                    ? 'bg-light-success-container text-light-on-success-container'
                    : camp.status === 'Near Cap'
                    ? 'bg-light-warning-container text-light-on-warning-container'
                    : camp.status === 'Paused'
                    ? 'bg-light-surface-container-low text-light-on-surface-variant'
                    : 'bg-light-secondary-container text-light-on-secondary-container';

                return (
                  <tr key={camp.id} className="hover:bg-light-surface-container-low">
                    <td className="px-4 py-4">
                      <p className="text-[14px] font-semibold text-light-on-surface">{camp.name}</p>
                      <p className="text-[12px] text-light-outline">
                        {camp.endDateLabel} · {camp.department}
                      </p>
                    </td>
                    <td className="px-4 py-4 text-[14px] tabular-nums whitespace-nowrap">
                      {formatInr(camp.budget)}
                    </td>
                    <td className="px-4 py-4 text-[14px] tabular-nums whitespace-nowrap">
                      {formatInr(camp.spent)}
                    </td>
                    <td className={`px-4 py-4 text-[14px] tabular-nums whitespace-nowrap ${remainingColor}`}>
                      {formatInr(remaining)}
                    </td>
                    <td className="px-4 py-4 text-[13px] tabular-nums whitespace-nowrap">
                      {camp.participantsCount} staff · {formatNumber(camp.redemptions)} red.
                    </td>
                    <td className="px-4 py-4">
                      <div className="flex items-center gap-2">
                        <div className="w-20 h-2 rounded-full bg-light-surface-container-low overflow-hidden">
                          <div
                            className={`h-full ${barColor}`}
                            style={{ width: `${Math.min(100, pct)}%` }}
                          />
                        </div>
                        <span className="text-[11px] font-semibold tabular-nums">
                          {pct.toFixed(1)}%
                        </span>
                      </div>
                    </td>
                    <td className="px-4 py-4">
                      <span className={`px-2 py-0.5 rounded-full text-[11px] font-semibold whitespace-nowrap ${pillClass}`}>
                        {camp.status}
                      </span>
                    </td>
                    <td className="px-4 py-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => openEdit(camp)}
                          aria-label={`Edit ${camp.name}`}
                          className="p-1.5 rounded-lg text-light-on-surface-variant hover:bg-light-surface hover:text-light-on-surface"
                        >
                          <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeletingCamp(camp)}
                          aria-label={`Delete ${camp.name}`}
                          className="p-1.5 rounded-lg text-light-on-surface-variant hover:bg-light-error-container hover:text-light-error"
                        >
                          <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* Create / Edit Campaign Modal */}
      {modalMode && (
        <div className="fixed inset-0 z-50 bg-sidebar-bg/50 flex items-center justify-center p-4">
          <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded-xl p-6 max-w-lg w-full shadow-xl flex flex-col gap-4">
            <div className="flex items-center justify-between">
              <h2 className="text-[18px] font-semibold text-light-on-surface">
                {modalMode === 'create' ? 'Create New Campaign' : 'Edit Campaign'}
              </h2>
              <button
                type="button"
                onClick={() => setModalMode(null)}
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
            <form onSubmit={handleSubmit} className="flex flex-col gap-4">
              <label className="flex flex-col gap-1">
                <span className="text-[12px] font-medium text-light-on-surface">Campaign Name</span>
                <input
                  type="text"
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="e.g. Q1 Product Launch Recognition"
                  className="px-3 py-2 rounded-lg border border-light-outline-variant bg-light-surface text-[14px]"
                />
              </label>
              <label className="flex flex-col gap-1">
                <span className="text-[12px] font-medium text-light-on-surface">
                  Description (optional)
                </span>
                <input
                  type="text"
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  placeholder="Incentive objective and eligibility criteria"
                  className="px-3 py-2 rounded-lg border border-light-outline-variant bg-light-surface text-[14px]"
                />
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <label className="flex flex-col gap-1">
                  <span className="text-[12px] font-medium text-light-on-surface">Budget (₹)</span>
                  <input
                    type="number"
                    min={10000}
                    required
                    value={form.budget}
                    onChange={(e) => setForm({ ...form, budget: e.target.value })}
                    className="px-3 py-2 rounded-lg border border-light-outline-variant bg-light-surface text-[14px] tabular-nums"
                  />
                </label>
                <label className="flex flex-col gap-1">
                  <span className="text-[12px] font-medium text-light-on-surface">
                    Target Department
                  </span>
                  <select
                    value={form.department}
                    onChange={(e) => setForm({ ...form, department: e.target.value })}
                    className="px-3 py-2 rounded-lg border border-light-outline-variant bg-light-surface text-[14px]"
                  >
                    <option value="All Employees">All Employees</option>
                    {ALL_DEPARTMENTS.map((dept) => (
                      <option key={dept} value={dept}>
                        {dept}
                      </option>
                    ))}
                  </select>
                </label>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <label className="flex flex-col gap-1">
                  <span className="text-[12px] font-medium text-light-on-surface">Start Date</span>
                  <input
                    type="date"
                    required
                    value={form.startDate}
                    onChange={(e) => setForm({ ...form, startDate: e.target.value })}
                    className="px-3 py-2 rounded-lg border border-light-outline-variant bg-light-surface text-[14px]"
                  />
                </label>
                <label className="flex flex-col gap-1">
                  <span className="text-[12px] font-medium text-light-on-surface">End Date</span>
                  <input
                    type="date"
                    required
                    value={form.endDate}
                    onChange={(e) => setForm({ ...form, endDate: e.target.value })}
                    className="px-3 py-2 rounded-lg border border-light-outline-variant bg-light-surface text-[14px]"
                  />
                </label>
              </div>
              {modalMode === 'edit' && (
                <label className="flex flex-col gap-1">
                  <span className="text-[12px] font-medium text-light-on-surface">Status</span>
                  <select
                    value={form.status}
                    onChange={(e) => setForm({ ...form, status: e.target.value as CampaignStatus })}
                    className="px-3 py-2 rounded-lg border border-light-outline-variant bg-light-surface text-[14px]"
                  >
                    <option value="Active">Active</option>
                    <option value="Near Cap">Near Cap</option>
                    <option value="Scheduled">Scheduled</option>
                    <option value="Paused">Paused</option>
                    <option value="Completed">Completed</option>
                  </select>
                </label>
              )}
              <div className="flex items-center justify-end gap-2 pt-3 border-t border-light-outline-variant">
                <button
                  type="button"
                  onClick={() => setModalMode(null)}
                  className="px-4 py-1.5 rounded-lg border border-light-outline-variant text-[12px] font-medium text-light-on-surface hover:bg-light-surface-container-low"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-4 py-1.5 rounded-lg bg-light-primary text-light-on-primary text-[12px] font-medium hover:opacity-95 disabled:opacity-60"
                >
                  {saving ? 'Saving...' : modalMode === 'create' ? 'Launch Campaign' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deletingCamp && (
        <div className="fixed inset-0 z-50 bg-sidebar-bg/50 flex items-center justify-center p-4">
          <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded-xl p-6 max-w-md w-full shadow-xl flex flex-col gap-4">
            <h2 className="text-[18px] font-semibold text-light-on-surface">Delete Campaign</h2>
            <p className="text-[14px] text-light-on-surface-variant">
              Delete <strong className="text-light-on-surface">{deletingCamp.name}</strong>? Past redemption records will remain safely preserved in the audit log.
            </p>
            <div className="flex items-center justify-end gap-2 pt-3 border-t border-light-outline-variant">
              <button
                type="button"
                onClick={() => setDeletingCamp(null)}
                className="px-4 py-1.5 rounded-lg border border-light-outline-variant text-[12px] font-medium text-light-on-surface"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={handleConfirmDelete}
                className="px-4 py-1.5 rounded-lg bg-light-error text-light-on-error text-[12px] font-medium hover:opacity-95 disabled:opacity-60"
              >
                {saving ? 'Deleting...' : 'Confirm Delete'}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
