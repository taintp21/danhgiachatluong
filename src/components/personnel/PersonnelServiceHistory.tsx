import type { SubjectRecord } from '../../types/emulation';

export function PersonnelServiceHistory({ person }: { person: SubjectRecord }) {
  return (
    <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
      <article className="lg:col-span-6 bg-surface-container-lowest border border-outline-variant rounded-xl p-5 flex flex-col gap-4 shadow-xs">
        <h3 className="font-title text-[15px] font-semibold text-on-surface">
          Lịch sử điều chuyển &amp; công tác
        </h3>
        <ul className="divide-y divide-outline-variant/70">
          <li className="py-3 flex items-start justify-between gap-3">
            <div>
              <p className="font-body text-[14px] text-on-surface font-medium">
                Công tác tại {person.group}
              </p>
              <p className="font-body text-[13px] text-on-surface-variant">
                {person.position}
                {person.note ? ` · ${person.note}` : ''}
              </p>
            </div>
            <span className="font-mono text-[12px] text-on-surface-variant tabular-nums shrink-0">
              {person.joined}
            </span>
          </li>
        </ul>
      </article>

      <article className="lg:col-span-6 bg-surface-container-lowest border border-outline-variant rounded-xl p-5 flex flex-col gap-4 shadow-xs">
        <h3 className="font-title text-[15px] font-semibold text-on-surface">
          Lịch sử thay đổi thông tin quân nhân
        </h3>
        <ul className="divide-y divide-outline-variant/70">
          {person.changes.map((change, index) => (
            <li key={index} className="py-3 font-body text-[13px] text-on-surface">
              {change}
            </li>
          ))}
        </ul>
      </article>
    </section>
  );
}
