import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Search, ChevronRight } from 'lucide-react';
import { Icon } from '@iconify/react';
import { programsApi } from '../../api/programs.api';
import type { Program } from '../../types';

const getImageUrl = (url?: string) => {
  if (!url) return '';
  if (url.includes('drive.google.com/file/d/')) {
    const fileId = url.split('/file/d/')[1]?.split('/')[0];
    return `https://drive.google.com/thumbnail?id=${fileId}&sz=w1200`;
  }
  return url;
};

export default function BrowseProgramsPage() {
  const [programs, setPrograms] = useState<Program[]>([]);
  const [query, setQuery]       = useState('');
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    programsApi.getAll()
      .then((res) => setPrograms(res.data.data ?? []))
      .catch(console.error)
      .finally(() => setIsLoading(false));
  }, []);

  const filtered = programs.filter((p) =>
    p.name.toLowerCase().includes(query.toLowerCase())
  );

  return (
    <div className="page">
      <header className="page-header page-header--centered">
        <h1 className="page-title">Programs</h1>
      </header>

      {/* Search bar */}
      <div className="search-bar">
        <Search size={16} className="search-bar__icon" />
        <input
          id="program-search"
          type="search"
          className="search-bar__input"
          placeholder="Search programs..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          aria-label="Search programs"
        />
      </div>

      {isLoading && (
        <div className="page-loader">
          <div className="spinner" aria-label="Loading programs" />
        </div>
      )}

      {!isLoading && filtered.length === 0 && (
        <div className="empty-state">
          <Icon icon="mdi:folder-open-outline" width={56} className="empty-state__icon" />
          <p className="empty-state__title">No programs found</p>
        </div>
      )}

      <div className="program-grid">
        {filtered.map((program) => (
          <Link
            key={program._id}
            to={`/programs/${program._id}`}
            className="program-card"
            aria-label={`View ${program.name} program`}
          >
            <div className="program-card__img-wrap">
              {program.imageUrl ? (
                <img src={getImageUrl(program.imageUrl)} alt={program.name} className="program-card__img" />
              ) : (
                <div className="program-card__img-placeholder">
                  <Icon icon="mdi:image-outline" width={32} />
                </div>
              )}
            </div>
            <div className="program-card__body">
              <h2 className="program-card__name">{program.name}</h2>
              <p className="program-card__desc">{program.description}</p>
            </div>
            <ChevronRight size={18} className="program-card__arrow" />
          </Link>
        ))}
      </div>
    </div>
  );
}
