import { useState } from 'react'
import { Pencil, Trash2 } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import Button from '../common/Button'
import DataTable from '../common/DataTable'

const PAGE = 15
const iconButton = 'grid size-11 cursor-pointer place-items-center rounded-lg hover:bg-page'

/** Newest first, a few at a time, with optional edit and delete buttons. */
export default function RecordTable({ caption, columns, rows, emptyMessage, onEdit, onDelete, canEdit }) {
  const { t } = useTranslation()
  const [limit, setLimit] = useState(PAGE)
  const sorted = [...rows].reverse().sort((a, b) => (b.date ?? '').localeCompare(a.date ?? ''))

  const all = onEdit
    ? [
        ...columns,
        {
          key: 'actions',
          label: t('common.actions'),
          align: 'right',
          render: (row) => (
            <span className="inline-flex">
              {(!canEdit || canEdit(row)) && (
                <button type="button" className={iconButton} onClick={() => onEdit(row)} aria-label={`${t('common.edit')} ${row.date ?? ''}`}>
                  <Pencil size={17} aria-hidden="true" />
                </button>
              )}
              {onDelete && (
                <button type="button" className={`${iconButton} text-danger`} onClick={() => onDelete(row)} aria-label={`${t('common.delete')} ${row.date ?? ''}`}>
                  <Trash2 size={17} aria-hidden="true" />
                </button>
              )}
            </span>
          ),
        },
      ]
    : columns

  return (
    <>
      <DataTable caption={caption} columns={all} rows={sorted.slice(0, limit)} emptyMessage={emptyMessage} />
      {sorted.length > limit && (
        <div className="mt-3 text-center">
          <Button variant="outline" onClick={() => setLimit(limit + PAGE)}>{t('common.showMore')}</Button>
        </div>
      )}
    </>
  )
}
