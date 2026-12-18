import { Attribution } from '../components/Attribution';

type PageSidebarProps = {
  activePage: number;
  pageCount: number;
  onPageSelected: (pageIndex: number) => void;
};

export function PageSidebar({ activePage, pageCount, onPageSelected }: PageSidebarProps) {
  return (
    <aside className="page-sidebar" aria-label="Pages">
      <div>
        <p className="panel-kicker">Pages</p>
        <div className="page-list">
          {Array.from({ length: pageCount }, (_, index) => (
            <button
              className={index === activePage ? 'page-chip active' : 'page-chip'}
              key={index}
              type="button"
              onClick={() => onPageSelected(index)}
            >
              <span>{index + 1}</span>
              Page {index + 1}
            </button>
          ))}
        </div>
      </div>

      <Attribution className="sidebar-creator" />
    </aside>
  );
}

