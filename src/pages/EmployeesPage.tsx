import React, { useEffect, useMemo, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Pencil,
  PlusCircle,
  Search,
  Trash2,
  UserPlus,
  UserSearch,
  X,
} from 'lucide-react';
import { apiRequest } from '../api/client';
import { useRewardIQ } from '../context/RewardIQContext';
import { ALL_DEPARTMENTS } from '../types';
import type { Department, Employee, EmployeeStatus, PaginatedEmployeesResponse } from '../types';
import { formatNumber, formatPoints } from '../utils/format';

const PREFERENCE_OPTIONS = ['Travel', 'Gift Cards', 'Shopping', 'Food Vouchers', 'Lifestyle'];

export function EmployeesPage() {
  const {
    employees,
    campaigns,
    navigate,
    allocatePoints,
    createEmployee,
    updateEmployee,
    deleteEmployee,
  } = useRewardIQ();

  const [search, setSearch] = useState('');
  const [deptFilter, setDeptFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [pointsFilter, setPointsFilter] = useState('all');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(25);
  const [pagedData, setPagedData] = useState<PaginatedEmployeesResponse | null>(null);
  const [loadingPage, setLoadingPage] = useState(false);

  // Allocate points modal
  const [grantOpen, setGrantOpen] = useState(false);
  const [grantEmployeeId, setGrantEmployeeId] = useState(employees[0]?.id ?? 'EMP-1042');
  const [grantEmpSearch, setGrantEmpSearch] = useState('');
  const [grantPoints, setGrantPoints] = useState('1000');
  const [grantCampaignId, setGrantCampaignId] = useState(campaigns[0]?.id ?? 'camp-1');
  const [grantReason, setGrantReason] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  // Add / Edit Employee modal
  const [empModalMode, setEmpModalMode] = useState<'create' | 'edit' | null>(null);
  const [editingEmpId, setEditingEmpId] = useState<string | null>(null);
  const [empForm, setEmpForm] = useState({
    name: '',
    email: '',
    role: '',
    department: 'Engineering' as Department,
    location: 'Bengaluru, IN',
    status: 'Active' as EmployeeStatus,
    manager: 'Priya Nair',
    availablePoints: '2500',
    preferences: ['Gift Cards', 'Travel'] as string[],
  });

  // Delete confirmation modal
  const [deletingEmp, setDeletingEmp] = useState<Employee | null>(null);

  const departmentOptions = useMemo(() => {
    const set = new Set<string>([
      ...ALL_DEPARTMENTS,
      ...employees.map((e) => e.department),
      ...(pagedData?.departments ?? []),
    ]);
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [employees, pagedData?.departments]);

  const filteredGrantEmployees = useMemo(() => {
    const q = grantEmpSearch.trim().toLowerCase();
    if (!q) return employees;
    return employees.filter(
      (e) =>
        e.name.toLowerCase().includes(q) ||
        e.id.toLowerCase().includes(q) ||
        e.department.toLowerCase().includes(q)
    );
  }, [employees, grantEmpSearch]);

  // Reset to page 1 when filters or page size change
  useEffect(() => {
    setPage(1);
  }, [search, deptFilter, statusFilter, pointsFilter, pageSize]);

  // Fetch paginated slice from SQLite REST API (re-syncs whenever employees mutate)
  useEffect(() => {
    let active = true;
    const params = new URLSearchParams({
      page: String(page),
      pageSize: String(pageSize),
      department: deptFilter,
      status: statusFilter,
      pointsTier: pointsFilter,
    });
    if (search.trim()) {
      params.set('search', search.trim());
    }
    setLoadingPage(true);
    apiRequest<PaginatedEmployeesResponse>(`/api/employees?${params.toString()}`)
      .then((res) => {
        if (active) {
          setPagedData(res);
          if (res.page !== page) setPage(res.page);
        }
      })
      .catch(() => {
        // Fallback to local slice if transient error occurs
      })
      .finally(() => {
        if (active) setLoadingPage(false);
      });
    return () => {
      active = false;
    };
  }, [page, pageSize, search, deptFilter, statusFilter, pointsFilter, employees]);

  const displayedEmployees = pagedData?.employees ?? employees.slice((page - 1) * pageSize, page * pageSize);
  const totalMatching = pagedData?.total ?? employees.length;
  const totalPages = pagedData?.totalPages ?? Math.max(1, Math.ceil(totalMatching / pageSize));
  const currentPage = pagedData?.page ?? page;
  const startRow = totalMatching === 0 ? 0 : (currentPage - 1) * pageSize + 1;
  const endRow = Math.min(totalMatching, currentPage * pageSize);

  const visiblePageNumbers = useMemo(() => {
    const pages: Array<number | 'ellipsis'> = [];
    if (totalPages <= 7) {
      for (let p = 1; p <= totalPages; p++) pages.push(p);
      return pages;
    }
    pages.push(1);
    if (currentPage > 3) pages.push('ellipsis');
    const start = Math.max(2, currentPage - 1);
    const end = Math.min(totalPages - 1, currentPage + 1);
    for (let p = start; p <= end; p++) pages.push(p);
    if (currentPage < totalPages - 2) pages.push('ellipsis');
    pages.push(totalPages);
    return pages;
  }, [currentPage, totalPages]);

  const resetFilters = () => {
    setSearch('');
    setDeptFilter('all');
    setStatusFilter('all');
    setPointsFilter('all');
    setPage(1);
  };

  const openCreateModal = () => {
    setFormError(null);
    setEditingEmpId(null);
    setEmpForm({
      name: '',
      email: '',
      role: '',
      department: 'Engineering',
      location: 'Bengaluru, IN',
      status: 'Active',
      manager: 'Priya Nair',
      availablePoints: '2500',
      preferences: ['Gift Cards', 'Travel'],
    });
    setEmpModalMode('create');
  };

  const openEditModal = (emp: Employee) => {
    setFormError(null);
    setEditingEmpId(emp.id);
    setEmpForm({
      name: emp.name,
      email: emp.email,
      role: emp.role,
      department: emp.department,
      location: emp.location,
      status: emp.status,
      manager: emp.manager,
      availablePoints: String(emp.availablePoints),
      preferences: emp.preferences,
    });
    setEmpModalMode('edit');
  };

  const togglePref = (pref: string) => {
    setEmpForm((prev) => {
      const exists = prev.preferences.includes(pref);
      if (exists) {
        return { ...prev, preferences: prev.preferences.filter((p) => p !== pref) };
      }
      return { ...prev, preferences: [...prev.preferences, pref] };
    });
  };

  const handleSaveEmployee = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setSubmitting(true);
    try {
      if (empModalMode === 'create') {
        await createEmployee({
          name: empForm.name,
          email: empForm.email,
          role: empForm.role,
          department: empForm.department,
          location: empForm.location,
          status: empForm.status,
          manager: empForm.manager,
          availablePoints: Math.max(0, parseInt(empForm.availablePoints, 10) || 0),
          preferences: empForm.preferences.length > 0 ? empForm.preferences : ['Gift Cards'],
        });
      } else if (empModalMode === 'edit' && editingEmpId) {
        await updateEmployee(editingEmpId, {
          name: empForm.name,
          email: empForm.email,
          role: empForm.role,
          department: empForm.department,
          location: empForm.location,
          status: empForm.status,
          manager: empForm.manager,
          preferences: empForm.preferences.length > 0 ? empForm.preferences : ['Gift Cards'],
        });
      }
      setEmpModalMode(null);
    } catch (err: unknown) {
      setFormError(err instanceof Error ? err.message : 'Unable to save employee.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deletingEmp) return;
    setSubmitting(true);
    try {
      await deleteEmployee(deletingEmp.id);
      setDeletingEmp(null);
    } finally {
      setSubmitting(false);
    }
  };

  const handleConfirmAllocation = async (e: React.FormEvent) => {
    e.preventDefault();
    const pts = parseInt(grantPoints, 10);
    if (!Number.isFinite(pts) || pts < 50) return;
    setFormError(null);
    setSubmitting(true);
    try {
      await allocatePoints(grantEmployeeId, pts, grantCampaignId, grantReason || undefined);
      setGrantReason('');
      setGrantOpen(false);
    } catch (err: unknown) {
      setFormError(err instanceof Error ? err.message : 'Allocation failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-[24px] leading-8 font-semibold tracking-tight text-light-on-surface">
            Employee Management
          </h1>
          <p className="text-[14px] text-light-on-surface-variant">
            Manage {formatNumber(employees.length)} employees across {departmentOptions.length} departments, tracking available reward points, engagement scores, and redemption histories.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface hover:bg-light-surface-container-low text-[14px] font-medium transition-colors shadow-sm whitespace-nowrap"
          >
            <UserPlus className="w-[18px] h-[18px]" aria-hidden="true" />
            <span>Add Employee</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setFormError(null);
              setGrantEmpSearch('');
              setGrantEmployeeId(employees[0]?.id ?? 'EMP-1042');
              setGrantCampaignId(campaigns[0]?.id ?? 'camp-1');
              setGrantOpen(true);
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-light-primary text-light-on-primary hover:opacity-95 text-[14px] font-medium transition-opacity shadow-sm whitespace-nowrap"
          >
            <PlusCircle className="w-[18px] h-[18px]" aria-hidden="true" />
            <span>Allocate Points</span>
          </button>
        </div>
      </div>

      {/* Filters Toolbar */}
      <section className="bg-light-surface-container-lowest border border-light-outline-variant rounded-xl p-4 shadow-sm flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center gap-2 flex-1">
          <div className="relative flex-1 min-w-[210px] max-w-sm">
            <Search
              className="w-[18px] h-[18px] text-light-outline absolute left-3 top-2.5 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filter by ID, name, email, or preference..."
              className="w-full pl-9 pr-4 py-1.5 rounded-lg border border-light-outline-variant bg-light-surface text-light-on-surface placeholder:text-light-outline text-[14px] focus:outline-none focus:border-light-primary focus:ring-1 focus:ring-light-primary"
            />
          </div>
          <select
            value={deptFilter}
            onChange={(e) => setDeptFilter(e.target.value)}
            aria-label="Filter by department"
            className="px-3 py-1.5 rounded-lg border border-light-outline-variant bg-light-surface text-light-on-surface text-[14px]"
          >
            <option value="all">All Departments ({departmentOptions.length})</option>
            {departmentOptions.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            aria-label="Filter by status"
            className="px-3 py-1.5 rounded-lg border border-light-outline-variant bg-light-surface text-light-on-surface text-[14px]"
          >
            <option value="all">All Statuses</option>
            <option value="Active">Active</option>
            <option value="On Leave">On Leave</option>
            <option value="Inactive">Inactive</option>
          </select>
          <select
            value={pointsFilter}
            onChange={(e) => setPointsFilter(e.target.value)}
            aria-label="Filter by points tier"
            className="px-3 py-1.5 rounded-lg border border-light-outline-variant bg-light-surface text-light-on-surface text-[14px]"
          >
            <option value="all">All Point Balances</option>
            <option value="high">5,000+ pts</option>
            <option value="mid">2,000 – 4,999 pts</option>
            <option value="low">Under 2,000 pts</option>
          </select>
        </div>
        <p className="text-[12px] font-medium text-light-on-surface-variant tabular-nums whitespace-nowrap">
          {totalMatching === employees.length
            ? `Showing ${startRow}–${endRow} of ${formatNumber(employees.length)} employees`
            : `Showing ${startRow}–${endRow} of ${formatNumber(totalMatching)} matching (${formatNumber(employees.length)} total)`}
        </p>
      </section>

      {/* Searchable Employee Table */}
      <section className="bg-light-surface-container-lowest border border-light-outline-variant rounded-xl shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead className="bg-light-surface-container-low border-b border-light-outline-variant">
              <tr>
                <th scope="col" className="px-4 py-2.5 text-[12px] font-medium text-light-on-surface-variant">
                  Employee ID
                </th>
                <th scope="col" className="px-4 py-2.5 text-[12px] font-medium text-light-on-surface-variant">
                  Name
                </th>
                <th scope="col" className="px-4 py-2.5 text-[12px] font-medium text-light-on-surface-variant">
                  Department
                </th>
                <th scope="col" className="px-4 py-2.5 text-[12px] font-medium text-light-on-surface-variant">
                  Status
                </th>
                <th scope="col" className="px-4 py-2.5 text-[12px] font-medium text-light-on-surface-variant">
                  Available Points
                </th>
                <th scope="col" className="px-4 py-2.5 text-[12px] font-medium text-light-on-surface-variant">
                  Engagement
                </th>
                <th scope="col" className="px-4 py-2.5 text-[12px] font-medium text-light-on-surface-variant">
                  Preferences
                </th>
                <th scope="col" className="px-4 py-2.5 text-[12px] font-medium text-light-on-surface-variant text-right">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className={`divide-y divide-light-outline-variant ${loadingPage ? 'opacity-65 transition-opacity' : ''}`}>
              {displayedEmployees.map((emp) => {
                const statusBadge =
                  emp.status === 'Active'
                    ? 'bg-light-success-container text-light-on-success-container'
                    : emp.status === 'On Leave'
                    ? 'bg-light-warning-container text-light-on-warning-container'
                    : 'bg-light-surface-container-low text-light-on-surface-variant';
                return (
                  <tr key={emp.id} className="hover:bg-light-surface-container-low transition-colors">
                    <td className="px-4 py-3.5 font-mono text-[12px] text-light-on-surface-variant whitespace-nowrap">
                      {emp.id}
                    </td>
                    <td className="px-4 py-3.5">
                      <button
                        type="button"
                        onClick={() => navigate('employee-detail', { employeeId: emp.id })}
                        className="text-[14px] font-semibold text-light-on-surface hover:text-light-primary text-left"
                      >
                        {emp.name}
                      </button>
                      <p className="text-[12px] text-light-outline">{emp.role}</p>
                    </td>
                    <td className="px-4 py-3.5 text-[13px] text-light-on-surface whitespace-nowrap">
                      {emp.department}
                    </td>
                    <td className="px-4 py-3.5">
                      <span className={`px-2 py-0.5 rounded-full text-[11px] font-semibold whitespace-nowrap ${statusBadge}`}>
                        {emp.status}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 text-[14px] font-semibold text-light-primary tabular-nums whitespace-nowrap">
                      {formatPoints(emp.availablePoints)}
                    </td>
                    <td className="px-4 py-3.5 text-[13px] tabular-nums whitespace-nowrap">
                      <div className="flex items-center gap-2">
                        <div className="w-14 h-1.5 rounded-full bg-light-surface-container-low overflow-hidden">
                          <div
                            className="h-full bg-brand-teal rounded-full"
                            style={{ width: `${emp.engagementScore}%` }}
                          />
                        </div>
                        <span className="text-[12px] font-medium text-light-on-surface">
                          {emp.engagementScore}%
                        </span>
                      </div>
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="flex flex-wrap gap-1">
                        {emp.preferences.slice(0, 2).map((pref) => (
                          <span
                            key={pref}
                            className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-light-surface-container-low text-light-on-surface-variant"
                          >
                            {pref}
                          </span>
                        ))}
                      </div>
                    </td>
                    <td className="px-4 py-3.5 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => navigate('employee-detail', { employeeId: emp.id })}
                          className="text-[12px] font-medium text-light-primary hover:underline"
                        >
                          Profile
                        </button>
                        <button
                          type="button"
                          onClick={() => openEditModal(emp)}
                          aria-label={`Edit ${emp.name}`}
                          className="p-1.5 rounded-lg text-light-on-surface-variant hover:bg-light-surface hover:text-light-on-surface"
                        >
                          <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeletingEmp(emp)}
                          aria-label={`Delete ${emp.name}`}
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

        {displayedEmployees.length === 0 && !loadingPage && (
          <div className="p-8 text-center flex flex-col items-center gap-2">
            <UserSearch className="w-9 h-9 text-light-outline" aria-hidden="true" />
            <p className="text-[16px] font-semibold text-light-on-surface">No matching employees</p>
            <p className="text-[14px] text-light-on-surface-variant">
              Try clearing your department, status, or points balance filters.
            </p>
            <button
              type="button"
              onClick={resetFilters}
              className="mt-1 px-4 py-1.5 rounded-lg border border-light-outline-variant text-[12px] font-medium text-light-on-surface hover:bg-light-surface-container-low"
            >
              Reset Filters
            </button>
          </div>
        )}

        {/* Pagination Footer */}
        {totalMatching > 0 && (
          <div className="px-4 py-3 border-t border-light-outline-variant bg-light-surface-container-low/60 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3 text-[12px] text-light-on-surface-variant">
              <span className="tabular-nums">
                Page <strong className="text-light-on-surface">{currentPage}</strong> of{' '}
                <strong className="text-light-on-surface">{totalPages}</strong> · {formatNumber(totalMatching)} records
              </span>
              <label className="inline-flex items-center gap-1.5">
                <span>Rows:</span>
                <select
                  aria-label="Rows per page"
                  value={pageSize}
                  onChange={(e) => setPageSize(Number(e.target.value))}
                  className="px-2 py-1 rounded border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface text-[12px]"
                >
                  <option value={15}>15</option>
                  <option value={25}>25</option>
                  <option value={50}>50</option>
                </select>
              </label>
            </div>

            <nav aria-label="Employee table pagination" className="flex items-center gap-1">
              <button
                type="button"
                disabled={currentPage <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-light-outline-variant bg-light-surface-container-lowest text-[12px] font-medium text-light-on-surface hover:bg-light-surface-container-low disabled:opacity-45"
              >
                <ChevronLeft className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Prev</span>
              </button>

              {visiblePageNumbers.map((item, idx) =>
                item === 'ellipsis' ? (
                  <span key={`e-${idx}`} className="px-2 text-[12px] text-light-outline">
                    …
                  </span>
                ) : (
                  <button
                    key={item}
                    type="button"
                    onClick={() => setPage(item)}
                    aria-current={item === currentPage ? 'page' : undefined}
                    className={`min-w-[32px] px-2.5 py-1.5 rounded-lg text-[12px] font-medium tabular-nums transition-colors ${
                      item === currentPage
                        ? 'bg-light-primary text-light-on-primary'
                        : 'border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface hover:bg-light-surface-container-low'
                    }`}
                  >
                    {item}
                  </button>
                )
              )}

              <button
                type="button"
                disabled={currentPage >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-light-outline-variant bg-light-surface-container-lowest text-[12px] font-medium text-light-on-surface hover:bg-light-surface-container-low disabled:opacity-45"
              >
                <span>Next</span>
                <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </nav>
          </div>
        )}
      </section>

      {/* Add / Edit Employee Modal */}
      {empModalMode && (
        <div className="fixed inset-0 z-50 bg-sidebar-bg/50 flex items-center justify-center p-4">
          <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded-xl p-6 max-w-lg w-full shadow-xl flex flex-col gap-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <h2 className="text-[18px] font-semibold text-light-on-surface">
                {empModalMode === 'create' ? 'Add New Employee' : `Edit Employee (${editingEmpId})`}
              </h2>
              <button
                type="button"
                onClick={() => setEmpModalMode(null)}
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
            <form onSubmit={handleSaveEmployee} className="flex flex-col gap-3.5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="flex flex-col gap-1">
                  <span className="text-[12px] font-medium text-light-on-surface">Full Name</span>
                  <input
                    type="text"
                    required
                    value={empForm.name}
                    onChange={(e) => setEmpForm({ ...empForm, name: e.target.value })}
                    placeholder="e.g. Aarav Joshi"
                    className="px-3 py-2 rounded-lg border border-light-outline-variant bg-light-surface text-[14px]"
                  />
                </label>
                <label className="flex flex-col gap-1">
                  <span className="text-[12px] font-medium text-light-on-surface">Work Email</span>
                  <input
                    type="email"
                    required
                    value={empForm.email}
                    onChange={(e) => setEmpForm({ ...empForm, email: e.target.value })}
                    placeholder="aarav.joshi@vanguardtech.demo"
                    className="px-3 py-2 rounded-lg border border-light-outline-variant bg-light-surface text-[14px]"
                  />
                </label>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="flex flex-col gap-1">
                  <span className="text-[12px] font-medium text-light-on-surface">Role / Title</span>
                  <input
                    type="text"
                    required
                    value={empForm.role}
                    onChange={(e) => setEmpForm({ ...empForm, role: e.target.value })}
                    placeholder="Senior Frontend Engineer"
                    className="px-3 py-2 rounded-lg border border-light-outline-variant bg-light-surface text-[14px]"
                  />
                </label>
                <label className="flex flex-col gap-1">
                  <span className="text-[12px] font-medium text-light-on-surface">Department</span>
                  <select
                    value={empForm.department}
                    onChange={(e) => setEmpForm({ ...empForm, department: e.target.value as Department })}
                    className="px-3 py-2 rounded-lg border border-light-outline-variant bg-light-surface text-[14px]"
                  >
                    {ALL_DEPARTMENTS.map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                  </select>
                </label>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <label className="flex flex-col gap-1">
                  <span className="text-[12px] font-medium text-light-on-surface">Location</span>
                  <input
                    type="text"
                    required
                    value={empForm.location}
                    onChange={(e) => setEmpForm({ ...empForm, location: e.target.value })}
                    className="px-3 py-2 rounded-lg border border-light-outline-variant bg-light-surface text-[14px]"
                  />
                </label>
                <label className="flex flex-col gap-1">
                  <span className="text-[12px] font-medium text-light-on-surface">Status</span>
                  <select
                    value={empForm.status}
                    onChange={(e) => setEmpForm({ ...empForm, status: e.target.value as EmployeeStatus })}
                    className="px-3 py-2 rounded-lg border border-light-outline-variant bg-light-surface text-[14px]"
                  >
                    <option value="Active">Active</option>
                    <option value="On Leave">On Leave</option>
                    <option value="Inactive">Inactive</option>
                  </select>
                </label>
                <label className="flex flex-col gap-1">
                  <span className="text-[12px] font-medium text-light-on-surface">Manager</span>
                  <input
                    type="text"
                    required
                    value={empForm.manager}
                    onChange={(e) => setEmpForm({ ...empForm, manager: e.target.value })}
                    className="px-3 py-2 rounded-lg border border-light-outline-variant bg-light-surface text-[14px]"
                  />
                </label>
              </div>
              {empModalMode === 'create' && (
                <label className="flex flex-col gap-1">
                  <span className="text-[12px] font-medium text-light-on-surface">
                    Initial Points Balance
                  </span>
                  <input
                    type="number"
                    min={0}
                    step={50}
                    value={empForm.availablePoints}
                    onChange={(e) => setEmpForm({ ...empForm, availablePoints: e.target.value })}
                    className="px-3 py-2 rounded-lg border border-light-outline-variant bg-light-surface text-[14px] tabular-nums"
                  />
                </label>
              )}
              <div className="flex flex-col gap-1.5">
                <span className="text-[12px] font-medium text-light-on-surface">
                  Reward Preferences
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {PREFERENCE_OPTIONS.map((pref) => {
                    const selected = empForm.preferences.includes(pref);
                    return (
                      <button
                        key={pref}
                        type="button"
                        onClick={() => togglePref(pref)}
                        className={`px-3 py-1 rounded-full text-[12px] font-medium border transition-colors ${
                          selected
                            ? 'bg-light-primary text-light-on-primary border-light-primary'
                            : 'bg-light-surface border-light-outline-variant text-light-on-surface-variant'
                        }`}
                      >
                        {pref}
                      </button>
                    );
                  })}
                </div>
              </div>
              <div className="flex items-center justify-end gap-2 pt-3 border-t border-light-outline-variant">
                <button
                  type="button"
                  onClick={() => setEmpModalMode(null)}
                  className="px-4 py-1.5 rounded-lg border border-light-outline-variant text-[12px] font-medium text-light-on-surface hover:bg-light-surface-container-low"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-4 py-1.5 rounded-lg bg-light-primary text-light-on-primary text-[12px] font-medium hover:opacity-95 disabled:opacity-60"
                >
                  {submitting ? 'Saving...' : empModalMode === 'create' ? 'Create Employee' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deletingEmp && (
        <div className="fixed inset-0 z-50 bg-sidebar-bg/50 flex items-center justify-center p-4">
          <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded-xl p-6 max-w-md w-full shadow-xl flex flex-col gap-4">
            <h2 className="text-[18px] font-semibold text-light-on-surface">Delete Employee</h2>
            <p className="text-[14px] text-light-on-surface-variant">
              Are you sure you want to delete{' '}
              <strong className="text-light-on-surface">
                {deletingEmp.name} ({deletingEmp.id})
              </strong>
              ? This will permanently remove their profile, points balance, and transaction history.
            </p>
            <div className="flex items-center justify-end gap-2 pt-3 border-t border-light-outline-variant">
              <button
                type="button"
                onClick={() => setDeletingEmp(null)}
                className="px-4 py-1.5 rounded-lg border border-light-outline-variant text-[12px] font-medium text-light-on-surface"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={handleConfirmDelete}
                className="px-4 py-1.5 rounded-lg bg-light-error text-light-on-error text-[12px] font-medium hover:opacity-95 disabled:opacity-60"
              >
                {submitting ? 'Deleting...' : 'Confirm Delete'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Allocate Points Modal */}
      {grantOpen && (
        <div className="fixed inset-0 z-50 bg-sidebar-bg/50 flex items-center justify-center p-4">
          <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded-xl p-6 max-w-md w-full shadow-xl flex flex-col gap-4">
            <div className="flex items-center justify-between">
              <h2 className="text-[18px] font-semibold text-light-on-surface">
                Allocate Reward Points
              </h2>
              <button
                type="button"
                onClick={() => setGrantOpen(false)}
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
            <form onSubmit={handleConfirmAllocation} className="flex flex-col gap-4">
              <div className="flex flex-col gap-1.5">
                <span className="text-[12px] font-medium text-light-on-surface">
                  Employee ({filteredGrantEmployees.length} of {employees.length})
                </span>
                <input
                  type="search"
                  value={grantEmpSearch}
                  onChange={(e) => {
                    const nextQ = e.target.value;
                    setGrantEmpSearch(nextQ);
                    const q = nextQ.trim().toLowerCase();
                    if (q) {
                      const first = employees.find(
                        (emp) =>
                          emp.name.toLowerCase().includes(q) ||
                          emp.id.toLowerCase().includes(q) ||
                          emp.department.toLowerCase().includes(q)
                      );
                      if (first) setGrantEmployeeId(first.id);
                    }
                  }}
                  placeholder="Search employee by name, ID, or department..."
                  className="px-3 py-1.5 rounded-lg border border-light-outline-variant bg-light-surface text-[12px]"
                />
                <select
                  value={grantEmployeeId}
                  onChange={(e) => setGrantEmployeeId(e.target.value)}
                  className="px-3 py-2 rounded-lg border border-light-outline-variant bg-light-surface text-[14px]"
                >
                  {filteredGrantEmployees.map((emp) => (
                    <option key={emp.id} value={emp.id}>
                      {emp.name} ({emp.id}) — {emp.department}
                    </option>
                  ))}
                </select>
              </div>
              <label className="flex flex-col gap-1">
                <span className="text-[12px] font-medium text-light-on-surface">Points to Grant</span>
                <input
                  type="number"
                  min={50}
                  step={50}
                  required
                  value={grantPoints}
                  onChange={(e) => setGrantPoints(e.target.value)}
                  className="px-3 py-2 rounded-lg border border-light-outline-variant bg-light-surface text-[14px] tabular-nums"
                />
              </label>
              <label className="flex flex-col gap-1">
                <span className="text-[12px] font-medium text-light-on-surface">Campaign</span>
                <select
                  value={grantCampaignId}
                  onChange={(e) => setGrantCampaignId(e.target.value)}
                  className="px-3 py-2 rounded-lg border border-light-outline-variant bg-light-surface text-[14px]"
                >
                  {campaigns.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </label>
              <label className="flex flex-col gap-1">
                <span className="text-[12px] font-medium text-light-on-surface">
                  Recognition Note (optional)
                </span>
                <input
                  type="text"
                  value={grantReason}
                  onChange={(e) => setGrantReason(e.target.value)}
                  placeholder="e.g. Q4 release reliability award"
                  className="px-3 py-2 rounded-lg border border-light-outline-variant bg-light-surface text-[14px]"
                />
              </label>
              <div className="flex items-center justify-end gap-2 pt-3 border-t border-light-outline-variant">
                <button
                  type="button"
                  onClick={() => setGrantOpen(false)}
                  className="px-4 py-1.5 rounded-lg border border-light-outline-variant text-[12px] font-medium text-light-on-surface hover:bg-light-surface-container-low"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-4 py-1.5 rounded-lg bg-light-primary text-light-on-primary text-[12px] font-medium hover:opacity-95 disabled:opacity-60"
                >
                  {submitting ? 'Allocating...' : 'Confirm Allocation'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
