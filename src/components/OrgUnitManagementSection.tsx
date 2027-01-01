import React, { useEffect, useRef, useState } from 'react';
import {
  Building2,
  ChevronDown,
  CornerDownRight,
  FolderMinus,
  FolderPlus,
  GripVertical,
  Pencil,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useAppData } from '../context/AppDataContext';
import { parseUserScopes, userHasScope } from '../utils/scopeUtils';
import type { SubjectRecord, SystemUser } from '../types/emulation';
import { OrgUnitManagementModals } from './OrgUnitManagementModals';
import {
  apiGetOrgUnitDescendants,
  apiGetOrgUnitHierarchy,
  apiUpdateOrgUnitOrder,
} from '../utils/apiClient';
import { formatOrgUnitLeafLabel, getHiddenSingleTopLevelUnit } from '../utils/orgUnitDisplay';

export function OrgUnitManagementSection() {
  const { orgUnits, users, subjects, addOrgUnit, updateOrgUnit, deleteOrgUnit, showToast } =
    useAppData();

  const [isUnitsExpanded, setIsUnitsExpanded] = useState(false);
  const [unitModalMode, setUnitModalMode] = useState<'add' | 'edit' | null>(null);
  const unitDraftNameRef = useRef<HTMLInputElement>(null);
  const [unitParentName, setUnitParentName] = useState('');
  const [editingUnitOriginal, setEditingUnitOriginal] = useState<string | null>(null);
  const [confirmDeleteUnit, setConfirmDeleteUnit] = useState<string | null>(null);
  const [deletePreview, setDeletePreview] = useState<string[]>([]);
  const [deletePreviewSubjects, setDeletePreviewSubjects] = useState<SubjectRecord[]>([]);
  const [deletePreviewUsers, setDeletePreviewUsers] = useState<
    Array<{ user: SystemUser; scopes: string[] }>
  >([]);
  const [unitHierarchy, setUnitHierarchy] = useState<
    Array<{ name: string; parentName: string | null }>
  >([]);
  const [collapsedOrgUnits, setCollapsedOrgUnits] = useState<Set<string> | null>(null);
  const [loadingDeletePreview, setLoadingDeletePreview] = useState(false);
  const [draggingUnit, setDraggingUnit] = useState<string | null>(null);
  const [dragOverUnit, setDragOverUnit] = useState<string | null>(null);
  const [dragOverPosition, setDragOverPosition] = useState<'before' | 'inside' | 'after' | null>(
    null
  );
  const [pendingMove, setPendingMove] = useState<{ source: string; target: string } | null>(null);
  useEffect(() => {
    let active = true;
    apiGetOrgUnitHierarchy()
      .then((items) => {
        if (active) setUnitHierarchy(items);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [orgUnits]);

  const hiddenTopLevelUnit = getHiddenSingleTopLevelUnit(orgUnits, unitHierarchy);
  const orderedOrgUnits: Array<{ unit: string; depth: number }> = [];
  const appendChildren = (parentName: string | null, depth: number, visited: Set<string>) => {
    unitHierarchy
      .filter((item) => item.parentName === parentName)
      .forEach((item) => {
        if (visited.has(item.name)) return;
        visited.add(item.name);
        orderedOrgUnits.push({ unit: item.name, depth });
        appendChildren(item.name, depth + 1, visited);
      });
  };
  appendChildren(null, 0, new Set());
  const effectiveCollapsedOrgUnits =
    collapsedOrgUnits ??
    new Set(
      unitHierarchy
        .filter(
          ({ name, parentName }) =>
            parentName !== null && unitHierarchy.some((item) => item.parentName === name)
        )
        .map(({ name }) => name)
    );
  const visibleOrgUnits = orderedOrgUnits.filter(({ unit }) => {
    let parentName = unitHierarchy.find((item) => item.name === unit)?.parentName ?? null;
    const seen = new Set<string>();
    while (parentName && !seen.has(parentName)) {
      if (effectiveCollapsedOrgUnits.has(parentName)) return false;
      seen.add(parentName);
      parentName = unitHierarchy.find((item) => item.name === parentName)?.parentName ?? null;
    }
    return true;
  });
  const orgUnitChildren = new Map<string, number>();
  unitHierarchy.forEach(({ parentName }) => {
    if (parentName) orgUnitChildren.set(parentName, (orgUnitChildren.get(parentName) ?? 0) + 1);
  });

  const openAddUnitModal = () => {
    setEditingUnitOriginal(null);
    setUnitParentName('');
    setUnitModalMode('add');
  };

  const openEditUnitModal = (unit: string) => {
    setEditingUnitOriginal(unit);
    setUnitParentName(unitHierarchy.find((item) => item.name === unit)?.parentName ?? '');
    setConfirmDeleteUnit(null);
    setUnitModalMode('edit');
  };

  const getBlockedParentNames = (unit: string | null): Set<string> => {
    const blocked = new Set<string>();
    if (!unit) return blocked;
    const visit = (name: string) => {
      if (blocked.has(name)) return;
      blocked.add(name);
      unitHierarchy.filter((item) => item.parentName === name).forEach((item) => visit(item.name));
    };
    visit(unit);
    return blocked;
  };

  const handleSaveUnit = (event: React.FormEvent) => {
    event.preventDefault();
    const unitDraftName = unitDraftNameRef.current?.value ?? '';
    if (unitModalMode === 'add') {
      const result = addOrgUnit(unitDraftName, unitParentName || null);
      if (!result.ok) {
        showToast(result.error || 'Không thể thêm đơn vị mới.', 'error');
        return;
      }
      showToast(`Đã thêm "${unitDraftName.trim()}" vào danh mục đơn vị.`);
    } else if (unitModalMode === 'edit' && editingUnitOriginal) {
      const result = updateOrgUnit(editingUnitOriginal, unitDraftName, unitParentName || null);
      if (!result.ok) {
        showToast(result.error || 'Không thể cập nhật đơn vị.', 'error');
        return;
      }
      showToast(`Đã cập nhật đơn vị "${editingUnitOriginal}".`);
    }
    setUnitModalMode(null);
    setEditingUnitOriginal(null);
    setUnitParentName('');
    setIsUnitsExpanded(true);
  };

  const openDeletePreview = async (unit: string) => {
    setConfirmDeleteUnit(unit);
    setLoadingDeletePreview(true);
    setDeletePreview([]);
    setDeletePreviewSubjects([]);
    setDeletePreviewUsers([]);
    try {
      const descendants = await apiGetOrgUnitDescendants(unit);
      const affectedUnits = Array.from(new Set([unit, ...descendants]));
      const affectedUnitSet = new Set(affectedUnits);
      setDeletePreview(affectedUnits);
      setDeletePreviewSubjects(subjects.filter((subject) => affectedUnitSet.has(subject.group)));
      setDeletePreviewUsers(
        users.flatMap((user) => {
          const linkedScopes = parseUserScopes(user.scope).filter((scope) =>
            affectedUnitSet.has(scope)
          );
          return linkedScopes.length > 0 ? [{ user, scopes: linkedScopes }] : [];
        })
      );
    } catch {
      setConfirmDeleteUnit(null);
      showToast(
        'Không tải được đầy đủ cây đơn vị và danh sách liên quan; không thể tiếp tục xóa. Vui lòng thử lại.',
        'error'
      );
    } finally {
      setLoadingDeletePreview(false);
    }
  };

  const confirmMoveUnit = () => {
    if (!pendingMove) return;
    const { source: sourceUnit, target: targetUnit } = pendingMove;
    const source = unitHierarchy.find((item) => item.name === sourceUnit);
    const target = unitHierarchy.find((item) => item.name === targetUnit);
    if (!source || !target) {
      setPendingMove(null);
      return;
    }
    const descendants = new Set<string>();
    const collect = (name: string) => {
      if (descendants.has(name)) return;
      descendants.add(name);
      unitHierarchy
        .filter((item) => item.parentName === name)
        .forEach((item) => collect(item.name));
    };
    collect(sourceUnit);
    if (descendants.has(targetUnit)) {
      showToast('Không thể chuyển đơn vị vào chính nó hoặc đơn vị cấp dưới.', 'error');
      setPendingMove(null);
      return;
    }
    const leafName = sourceUnit.split(' / ').pop() ?? sourceUnit;
    const nextRoot = `${targetUnit} / ${leafName}`;
    const remap = new Map(
      [...descendants].map((name) => [
        name,
        name === sourceUnit ? nextRoot : nextRoot + name.slice(sourceUnit.length),
      ])
    );
    const nextHierarchy = unitHierarchy.map((item) => ({
      name: remap.get(item.name) ?? item.name,
      parentName:
        item.name === sourceUnit
          ? targetUnit
          : item.parentName
            ? (remap.get(item.parentName) ?? item.parentName)
            : null,
    }));
    const result = updateOrgUnit(sourceUnit, leafName, targetUnit);
    setPendingMove(null);
    if (!result.ok) {
      showToast(result.error || 'Không thể chuyển đơn vị.', 'error');
      return;
    }
    setUnitHierarchy(nextHierarchy);
    setCollapsedOrgUnits((prev) => {
      if (!prev) return prev;
      const next = new Set(prev);
      descendants.forEach((name) => {
        if (next.delete(name)) next.add(remap.get(name)!);
      });
      return next;
    });
    showToast(
      `Đã chuyển "${leafName}" vào "${formatOrgUnitLeafLabel(targetUnit, hiddenTopLevelUnit)}".`
    );
  };

  const handleDropUnit = async (
    targetUnit: string,
    dropPosition: 'inside' | 'before' | 'after'
  ) => {
    const sourceUnit = draggingUnit;
    setDraggingUnit(null);
    setDragOverUnit(null);
    setDragOverPosition(null);
    if (!sourceUnit || sourceUnit === targetUnit) return;
    const source = unitHierarchy.find((item) => item.name === sourceUnit);
    const target = unitHierarchy.find((item) => item.name === targetUnit);
    if (!source || !target) return;

    if (source.parentName !== target.parentName || dropPosition === 'inside') {
      const descendants = new Set<string>();
      const collect = (name: string) => {
        if (descendants.has(name)) return;
        descendants.add(name);
        unitHierarchy
          .filter((item) => item.parentName === name)
          .forEach((item) => collect(item.name));
      };
      collect(sourceUnit);
      if (descendants.has(targetUnit)) {
        showToast('Không thể chuyển đơn vị vào chính nó hoặc đơn vị cấp dưới.', 'error');
        return;
      }
      setPendingMove({ source: sourceUnit, target: targetUnit });
      return;
    }

    const siblings = unitHierarchy.filter((item) => item.parentName === source.parentName);
    const fromIndex = siblings.findIndex((item) => item.name === sourceUnit);
    const toIndex = siblings.findIndex((item) => item.name === targetUnit);
    if (fromIndex < 0 || toIndex < 0) return;
    const [moved] = siblings.splice(fromIndex, 1);
    const adjustedTargetIndex = toIndex - (fromIndex < toIndex ? 1 : 0);
    siblings.splice(adjustedTargetIndex + (dropPosition === 'after' ? 1 : 0), 0, moved);
    const children = new Map<string | null, typeof unitHierarchy>();
    unitHierarchy.forEach((item) =>
      children.set(item.parentName, [...(children.get(item.parentName) ?? []), item])
    );
    children.set(source.parentName, siblings);
    const nextHierarchy: typeof unitHierarchy = [];
    const append = (parentName: string | null) =>
      (children.get(parentName) ?? []).forEach((item) => {
        nextHierarchy.push(item);
        append(item.name);
      });
    append(null);
    try {
      const savedHierarchy = await apiUpdateOrgUnitOrder(nextHierarchy.map((item) => item.name));
      setUnitHierarchy(savedHierarchy);
      showToast('Đã lưu thứ tự đơn vị.');
    } catch (error) {
      showToast(error instanceof Error ? error.message : 'Không thể lưu thứ tự đơn vị.', 'error');
    }
  };

  const handleDelete = (unit: string) => {
    const result = deleteOrgUnit(unit, deletePreview.length ? deletePreview : [unit]);
    if (!result.ok) {
      showToast(result.error || 'Không thể xóa đơn vị này.', 'error');
      setConfirmDeleteUnit(null);
      return;
    }
    showToast(`Đã xóa đơn vị "${unit}".`);
    setConfirmDeleteUnit(null);
    setDeletePreview([]);
    setDeletePreviewSubjects([]);
    setDeletePreviewUsers([]);
  };

  return (
    <>
      {/* Thêm đơn vị / phạm vi phụ trách (Collapsible) */}
      <section
        id="cai-dat"
        className="scroll-mt-24 bg-surface-container-lowest border border-outline-variant rounded-xl overflow-hidden"
      >
        <button
          type="button"
          onClick={() => setIsUnitsExpanded((prev) => !prev)}
          aria-expanded={isUnitsExpanded}
          className={`w-full px-5 sm:px-6 py-4 flex items-center justify-between gap-4 text-left transition-colors hover:bg-surface-container-low/60 ${
            isUnitsExpanded ? 'bg-surface-container-low/50 border-b border-outline-variant' : ''
          }`}
        >
          <div className="flex items-start gap-3 min-w-0">
            <div className="w-9 h-9 rounded-lg bg-primary/10 text-primary flex items-center justify-center shrink-0 mt-0.5">
              <Building2 className="w-[18px] h-[18px]" />
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2.5">
                <h2 className="font-title text-[16px] leading-6 font-semibold text-on-surface">
                  Thêm đơn vị / phạm vi phụ trách
                </h2>
                <span className="inline-flex items-baseline gap-1.5 px-2.5 py-0.5 rounded-md bg-primary/10 border border-primary/25 text-primary">
                  <span className="font-mono text-[14px] font-bold tabular-nums">
                    {orgUnits.length}
                  </span>
                  <span className="font-label text-[12px] font-semibold">đơn vị đang áp dụng</span>
                </span>
              </div>
              <p className="font-body text-[13px] text-on-surface-variant mt-1">
                {isUnitsExpanded
                  ? 'Danh sách này đồng bộ trực tiếp với mục Đơn vị / Phạm vi phụ trách khi tạo tài khoản mới và các bộ lọc.'
                  : 'Nhấn để mở rộng quản lý danh sách đơn vị'}
              </p>
            </div>
          </div>

          <span className="inline-flex items-center gap-1.5 font-label text-[12.5px] font-medium text-on-surface-variant shrink-0">
            <span className="hidden sm:inline">{isUnitsExpanded ? 'Thu gọn' : 'Mở rộng'}</span>
            <ChevronDown
              className={`w-4 h-4 transition-transform duration-150 ${
                isUnitsExpanded ? 'rotate-180 text-primary' : ''
              }`}
            />
          </span>
        </button>

        <AnimatePresence initial={false}>
          {isUnitsExpanded && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
              className="overflow-hidden"
            >
              <div className="p-4 sm:px-6 border-b border-outline-variant flex items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={openAddUnitModal}
                  className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg bg-primary text-on-primary font-label text-[13px] font-semibold hover:opacity-90 transition-opacity whitespace-nowrap"
                >
                  <Plus className="w-4 h-4" />
                  <span>Thêm đơn vị</span>
                </button>
              </div>

              <div className="max-h-[420px] overflow-auto">
                <table className="w-full min-w-[540px] text-left border-collapse">
                  <thead className="sticky top-0 z-10 bg-surface-container-low/40 border-b border-outline-variant">
                    <tr>
                      <th className="px-5 py-3 w-14 font-label text-[11.5px] font-semibold uppercase tracking-wider text-on-surface-variant whitespace-nowrap">
                        TT
                      </th>
                      <th className="px-4 py-3 font-label text-[11.5px] font-semibold uppercase tracking-wider text-on-surface-variant">
                        Đơn vị / Phạm vi phụ trách
                      </th>
                      <th className="px-4 py-3 font-label text-[11.5px] font-semibold uppercase tracking-wider text-on-surface-variant whitespace-nowrap">
                        Đang áp dụng
                      </th>
                      <th className="px-5 py-3 font-label text-[11.5px] font-semibold uppercase tracking-wider text-on-surface-variant text-right whitespace-nowrap">
                        Thao tác
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-outline-variant">
                    <AnimatePresence initial={false}>
                      {(orderedOrgUnits.length
                        ? visibleOrgUnits
                        : orgUnits.map((unit) => ({ unit, depth: 0 }))
                      ).map(({ unit, depth }, idx) => {
                        const hasChildren = (orgUnitChildren.get(unit) ?? 0) > 0;
                        const isCollapsed = effectiveCollapsedOrgUnits.has(unit);
                        const subjectCount = subjects.filter((s) => s.group === unit).length;
                        const userCount = users.filter((u) => userHasScope(u.scope, unit)).length;
                        return (
                          <tr
                            key={unit}
                            onDragEnter={(event) => {
                              if (draggingUnit && draggingUnit !== unit) {
                                event.preventDefault();
                                setDragOverUnit(unit);
                              }
                            }}
                            onDragOver={(event) => {
                              if (draggingUnit && draggingUnit !== unit) {
                                event.preventDefault();
                                event.dataTransfer.dropEffect = 'move';
                                setDragOverUnit(unit);
                                const bounds = event.currentTarget.getBoundingClientRect();
                                const position =
                                  (event.clientY - bounds.top) / Math.max(bounds.height, 1);
                                const source = unitHierarchy.find(
                                  (item) => item.name === draggingUnit
                                );
                                const target = unitHierarchy.find((item) => item.name === unit);
                                setDragOverPosition(
                                  source && target && source.parentName !== target.parentName
                                    ? 'inside'
                                    : position < 0.4
                                      ? 'before'
                                      : position > 0.6
                                        ? 'after'
                                        : 'inside'
                                );
                              }
                            }}
                            onDragLeave={(event) => {
                              if (
                                !event.currentTarget.contains(event.relatedTarget as Node | null)
                              ) {
                                setDragOverUnit((current) => (current === unit ? null : current));
                                setDragOverPosition(null);
                              }
                            }}
                            onDrop={(event) => {
                              event.preventDefault();
                              event.stopPropagation();
                              const source = unitHierarchy.find(
                                (item) => item.name === draggingUnit
                              );
                              const target = unitHierarchy.find((item) => item.name === unit);
                              const bounds = event.currentTarget.getBoundingClientRect();
                              const position =
                                (event.clientY - bounds.top) / Math.max(bounds.height, 1);
                              const dropPosition =
                                source && target && source.parentName === target.parentName
                                  ? position < 0.4
                                    ? 'before'
                                    : position > 0.6
                                      ? 'after'
                                      : 'inside'
                                  : 'inside';
                              void handleDropUnit(unit, dropPosition);
                            }}
                            tabIndex={hasChildren ? 0 : undefined}
                            aria-expanded={hasChildren ? !isCollapsed : undefined}
                            onClick={
                              hasChildren
                                ? () =>
                                    setCollapsedOrgUnits((prev) => {
                                      const next = new Set(prev ?? effectiveCollapsedOrgUnits);
                                      if (next.has(unit)) next.delete(unit);
                                      else next.add(unit);
                                      return next;
                                    })
                                : undefined
                            }
                            onKeyDown={
                              hasChildren
                                ? (event) => {
                                    if (event.key === 'Enter' || event.key === ' ') {
                                      event.preventDefault();
                                      setCollapsedOrgUnits((prev) => {
                                        const next = new Set(prev ?? effectiveCollapsedOrgUnits);
                                        if (next.has(unit)) next.delete(unit);
                                        else next.add(unit);
                                        return next;
                                      });
                                    }
                                  }
                                : undefined
                            }
                            className={`transition-colors ${draggingUnit === unit ? 'opacity-35' : 'hover:bg-surface-container-low/40'} ${dragOverUnit === unit && dragOverPosition === 'inside' ? 'bg-primary/10 ring-2 ring-inset ring-primary' : ''} ${dragOverUnit === unit && dragOverPosition === 'before' ? 'border-t-4 border-t-primary bg-primary/5' : ''} ${dragOverUnit === unit && dragOverPosition === 'after' ? 'border-b-4 border-b-primary bg-primary/5' : ''} ${hasChildren ? 'focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary focus-visible:outline-offset-[-2px]' : ''}`}
                          >
                            <td className="px-5 py-3.5 font-mono text-[13px] text-on-surface-variant tabular-nums">
                              <span className="inline-flex items-center gap-1">
                                <span
                                  draggable
                                  onDragStart={(event) => {
                                    event.stopPropagation();
                                    setDraggingUnit(unit);
                                    event.dataTransfer.effectAllowed = 'move';
                                  }}
                                  onDragEnd={() => {
                                    setDraggingUnit(null);
                                    setDragOverUnit(null);
                                    setDragOverPosition(null);
                                  }}
                                  onClick={(event) => event.stopPropagation()}
                                  className="inline-flex cursor-grab active:cursor-grabbing touch-none"
                                  title="Kéo để sắp xếp đơn vị"
                                  aria-label={`Kéo để sắp xếp ${unit}`}
                                >
                                  <GripVertical
                                    className="h-4 w-4 text-on-surface-variant/60"
                                    aria-hidden="true"
                                  />
                                </span>
                                {idx + 1}
                              </span>
                            </td>
                            <td className="px-4 py-3.5">
                              <span
                                className="inline-flex items-center font-body text-[13.5px] font-medium text-on-surface"
                                style={{ paddingLeft: depth * 18 }}
                              >
                                {hasChildren ? (
                                  <button
                                    type="button"
                                    aria-hidden="true"
                                    tabIndex={-1}
                                    aria-label={isCollapsed ? `Mở rộng ${unit}` : `Thu gọn ${unit}`}
                                    title={
                                      isCollapsed ? 'Mở rộng đơn vị con' : 'Thu gọn đơn vị con'
                                    }
                                    className="inline-flex items-center justify-center w-8 h-8 mr-1 rounded-md hover:bg-surface-container-high text-on-surface-variant transition-colors"
                                  >
                                    {isCollapsed ? (
                                      <FolderPlus className="w-5 h-5" />
                                    ) : (
                                      <FolderMinus className="w-5 h-5" />
                                    )}
                                  </button>
                                ) : (
                                  <span className="inline-block w-6 mr-1" />
                                )}
                                {depth > 0 ? (
                                  <CornerDownRight
                                    className="inline-block w-3.5 h-3.5 mr-1 text-on-surface-variant/60 align-[-2px]"
                                    aria-hidden="true"
                                  />
                                ) : null}
                                {formatOrgUnitLeafLabel(unit, hiddenTopLevelUnit)}
                                {dragOverUnit === unit && draggingUnit !== unit ? (
                                  <span className="ml-2 inline-flex items-center rounded-full bg-primary/15 px-2 py-0.5 text-[11px] font-semibold text-primary">
                                    {dragOverPosition === 'before'
                                      ? 'Thả để đưa lên trên'
                                      : dragOverPosition === 'after'
                                        ? 'Thả để đưa xuống dưới'
                                        : 'Thả để chọn đơn vị cha'}
                                  </span>
                                ) : null}
                              </span>
                            </td>
                            <td className="px-4 py-3.5 font-mono text-[12.5px] text-on-surface-variant tabular-nums whitespace-nowrap">
                              {subjectCount} quân nhân · {userCount} tài khoản
                            </td>
                            <td className="px-5 py-3.5 text-right whitespace-nowrap">
                              <div className="inline-flex items-center justify-end gap-3">
                                <button
                                  type="button"
                                  onClick={(event) => {
                                    event.stopPropagation();
                                    openEditUnitModal(unit);
                                  }}
                                  className="inline-flex items-center gap-1 font-label text-[12.5px] font-medium text-primary hover:underline whitespace-nowrap"
                                >
                                  <Pencil className="w-3.5 h-3.5" />
                                  <span>Sửa</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={(event) => {
                                    event.stopPropagation();
                                    void openDeletePreview(unit);
                                  }}
                                  className="inline-flex items-center gap-1 font-label text-[12.5px] font-medium text-on-surface-variant hover:text-error transition-colors whitespace-nowrap"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                  <span>Xóa</span>
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </AnimatePresence>
                  </tbody>
                </table>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </section>

      <AnimatePresence>
        {pendingMove && (
          <motion.div
            className="fixed inset-0 z-[100] flex items-center justify-center bg-black/45 p-4"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onMouseDown={(event) => {
              if (event.target === event.currentTarget) setPendingMove(null);
            }}
          >
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-labelledby="confirm-org-unit-move-title"
              className="w-full max-w-md rounded-2xl border border-outline-variant bg-surface-container-lowest p-5 shadow-2xl"
              initial={{ opacity: 0, y: 12, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 8, scale: 0.98 }}
            >
              <div className="flex items-start gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                  <Building2 className="h-5 w-5" />
                </div>
                <div className="min-w-0 flex-1">
                  <h3
                    id="confirm-org-unit-move-title"
                    className="text-base font-semibold text-on-surface"
                  >
                    Xác nhận chuyển đơn vị
                  </h3>
                  <p className="mt-1 text-sm text-on-surface-variant">
                    Bạn sắp thay đổi vị trí của đơn vị trong cây tổ chức.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setPendingMove(null)}
                  aria-label="Đóng"
                  className="rounded-lg p-1.5 text-on-surface-variant hover:bg-surface-container-high"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <div className="my-4 space-y-2 rounded-xl border border-outline-variant bg-surface-container-low/50 p-3 text-sm">
                <div>
                  <p className="text-xs font-medium text-on-surface-variant">Đơn vị được chuyển</p>
                  <p className="mt-0.5 font-semibold text-on-surface">
                    {formatOrgUnitLeafLabel(pendingMove.source, hiddenTopLevelUnit)}
                  </p>
                  <p className="text-xs text-on-surface-variant">{pendingMove.source}</p>
                </div>
                <div className="flex items-center gap-2 text-primary">
                  <CornerDownRight className="h-4 w-4" />
                  <span className="text-xs font-semibold">Chuyển vào bên trong</span>
                </div>
                <div>
                  <p className="text-xs font-medium text-on-surface-variant">Đơn vị cha mới</p>
                  <p className="mt-0.5 font-semibold text-on-surface">
                    {formatOrgUnitLeafLabel(pendingMove.target, hiddenTopLevelUnit)}
                  </p>
                  <p className="text-xs text-on-surface-variant">{pendingMove.target}</p>
                </div>
              </div>
              <p className="text-xs leading-5 text-on-surface-variant">
                Các đơn vị cấp dưới, quân nhân và phạm vi tài khoản liên quan sẽ được cập nhật theo
                đơn vị mới.
              </p>
              <div className="mt-5 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setPendingMove(null)}
                  className="rounded-lg border border-outline-variant px-4 py-2 text-sm font-medium text-on-surface hover:bg-surface-container-low"
                >
                  Hủy
                </button>
                <button
                  type="button"
                  onClick={confirmMoveUnit}
                  className="rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-on-primary hover:opacity-90"
                >
                  Xác nhận chuyển
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <OrgUnitManagementModals
        unitModalMode={unitModalMode}
        setUnitModalMode={setUnitModalMode}
        editingUnitOriginal={editingUnitOriginal}
        unitDraftNameRef={unitDraftNameRef}
        handleSaveUnit={handleSaveUnit}
        unitParentName={unitParentName}
        setUnitParentName={setUnitParentName}
        orderedOrgUnits={orderedOrgUnits}
        getBlockedParentNames={getBlockedParentNames}
        confirmDeleteUnit={confirmDeleteUnit}
        setConfirmDeleteUnit={setConfirmDeleteUnit}
        loadingDeletePreview={loadingDeletePreview}
        deletePreview={deletePreview}
        deletePreviewSubjects={deletePreviewSubjects}
        deletePreviewUsers={deletePreviewUsers}
        setDeletePreview={setDeletePreview}
        handleDelete={handleDelete}
        unitHierarchy={unitHierarchy}
      />
    </>
  );
}
