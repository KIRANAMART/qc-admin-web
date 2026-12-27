'use client';

import { useState } from 'react';
import { DragHandle, DropLine } from '../../shared/components/drag-handle';
import { moved, useDragOrder } from '../../shared/hooks/use-drag-order';
import type { CatalogAbilities } from '../../shared/types';
import type { NewOrder } from '../api/use-reorder-categories';
import type { CategoryNode } from '../lib/tree';
import type { Category } from '../types';
import { CategoryRow } from './category-row';
import { CategoryRowMenu } from './category-row-menu';

export interface TreeProps {
  nodes: CategoryNode[];
  /** While searching every branch is open and the order is locked. */
  search: string;
  open: ReadonlySet<string>;
  onToggle: (id: string) => void;
  abilities: CatalogAbilities;
  /** An order is being saved: the next change has to wait for its version. */
  busy: boolean;
  onOrder: (order: NewOrder) => void;
  onSwitch: (category: Category) => void;
  onDelete: (category: Category) => void;
}

/** CAT-W1.1: the category tree. The order is saved as soon as a category is dropped. */
export function CategoryTree(props: TreeProps) {
  /** Id of the branch a category is being dragged in; the others are dimmed. */
  const [dragBranch, setDragBranch] = useState<string | null | undefined>(undefined);
  return (
    <div className='rounded-lg border'>
      <div
        aria-hidden='true'
        className='bg-muted text-muted-foreground hidden h-9 items-center gap-2 rounded-t-lg border-b pr-1 text-sm font-medium md:flex'
      >
        <span className='flex-1 pl-16'>Category</span>
        <span className='w-28'>Products</span>
        <span className='w-32'>Status</span>
        <span className='w-9' />
      </div>
      <Branch {...props} parent={null} dragBranch={dragBranch} setDragBranch={setDragBranch} />
    </div>
  );
}

function Branch({
  parent,
  dragBranch,
  setDragBranch,
  ...tree
}: TreeProps & {
  parent: Category | null;
  dragBranch: string | null | undefined;
  setDragBranch: (parentId: string | null | undefined) => void;
}) {
  const { nodes, search, open, abilities, busy } = tree;
  const parentId = parent?.id ?? null;
  const ids = nodes.map(({ category }) => category.id);
  const searching = search.trim() !== '';
  const canOrder = abilities.canEdit && !searching;

  const move = (from: number, to: number) => tree.onOrder({ parentId, ids: moved(ids, from, to) });
  const order = useDragOrder({
    ids,
    disabled: busy,
    onMove: move,
    onDragging: (active) => setDragBranch(active ? parentId : undefined)
  });
  const lifted = order.dragging === null ? null : nodes[order.dragging]?.category;

  return (
    <>
      <ul aria-label={parent ? `Inside ${parent.name}` : 'Categories'}>
        {nodes.map(({ category, children }, index) => {
          const isOpen = searching || open.has(category.id);
          return (
            <li
              key={category.id}
              ref={order.itemRef(category.id)}
              className={order.dragging === index ? 'relative opacity-40' : 'relative'}
            >
              <DropLine at={order.lineAt(index)} />
              <CategoryRow
                category={category}
                search={search}
                open={children.length > 0 ? isOpen : null}
                onToggle={() => tree.onToggle(category.id)}
                abilities={abilities}
                dimmed={dragBranch !== undefined && dragBranch !== parentId}
                handle={
                  canOrder && (
                    <DragHandle
                      name={category.name}
                      order={order}
                      index={index}
                      busy={busy}
                      className='hidden md:flex'
                    />
                  )
                }
                menu={
                  <CategoryRowMenu
                    category={category}
                    abilities={abilities}
                    move={
                      canOrder
                        ? {
                            up: index > 0 && !busy ? () => move(index, index - 1) : null,
                            down:
                              index < nodes.length - 1 && !busy
                                ? () => move(index, index + 1)
                                : null
                          }
                        : null
                    }
                    onSwitch={() => tree.onSwitch(category)}
                    onDelete={() => tree.onDelete(category)}
                  />
                }
              />
              {children.length > 0 && isOpen && (
                <Branch
                  {...tree}
                  nodes={children}
                  parent={category}
                  dragBranch={dragBranch}
                  setDragBranch={setDragBranch}
                />
              )}
            </li>
          );
        })}
      </ul>
      {lifted && order.pointer && (
        <div
          aria-hidden='true'
          className='bg-card border-primary pointer-events-none fixed z-50 max-w-sm rounded-lg border-2 px-3 py-2 text-sm font-semibold shadow-lg'
          style={{ left: order.pointer.x + 14, top: order.pointer.y - 18 }}
        >
          {lifted.name}
        </div>
      )}
    </>
  );
}
