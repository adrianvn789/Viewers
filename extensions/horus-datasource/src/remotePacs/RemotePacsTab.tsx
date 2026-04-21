/**
 * Remote PACS tab for the Worklist: PACS picker, C-FIND form, result table,
 * Retrieve button, and polling retrieval status list.
 *
 * Per DESC-09 / D-06..D-10.
 */

import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  listRemotePacs,
  RemotePacs,
  searchStudies,
  retrieveStudy,
} from './api';
import { EchoButton } from './EchoButton';
import { RetrievalJobsList, JobItem } from './RetrievalJobsList';

const QUERY_FIELDS = [
  'PatientID',
  'PatientName',
  'AccessionNumber',
  'StudyDate',
  'Modality',
] as const;

type QueryField = (typeof QUERY_FIELDS)[number];

const extractVal = (row: any, tag: string): string => {
  if (!row) return '';
  const v = row[tag]?.Value?.[0];
  if (typeof v === 'string') return v;
  if (v && typeof v === 'object' && 'Alphabetic' in v) {
    return (v as { Alphabetic: string }).Alphabetic;
  }
  return row[tag] ?? '';
};

export const RemotePacsTab: React.FC = () => {
  const { t } = useTranslation('Horus');
  const [pacsList, setPacsList] = useState<RemotePacs[]>([]);
  const [selectedPacs, setSelectedPacs] = useState<string>('');
  const [query, setQuery] = useState<Partial<Record<QueryField, string>>>({});
  const [results, setResults] = useState<any[]>([]);
  const [jobs, setJobs] = useState<JobItem[]>([]);
  const [searching, setSearching] = useState(false);
  const [loadError, setLoadError] = useState<string>('');

  useEffect(() => {
    listRemotePacs()
      .then(list => {
        setPacsList(list);
        if (list.length) setSelectedPacs(prev => prev || list[0].id);
      })
      .catch(e => setLoadError(String(e?.message || e)));
  }, []);

  const onSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPacs) return;
    setSearching(true);
    try {
      const cleaned = Object.fromEntries(
        Object.entries(query).filter(([, v]) => v)
      ) as Record<string, string>;
      const r = await searchStudies(selectedPacs, cleaned);
      setResults(r.studies);
    } catch (err: any) {
      setLoadError(String(err?.message || err));
    } finally {
      setSearching(false);
    }
  };

  const onRetrieve = async (studyUid: string) => {
    try {
      const r = await retrieveStudy(selectedPacs, studyUid);
      setJobs(prev => [
        ...prev,
        {
          jobId: r.job_id,
          studyUid,
          state: 'pending',
          error: null,
        },
      ]);
    } catch (err: any) {
      setLoadError(String(err?.message || err));
    }
  };

  return (
    <div data-testid="remote-pacs-tab" style={{ padding: 12, color: '#ddd' }}>
      <h2 style={{ marginTop: 0 }}>{t('remotePacs.title')}</h2>
      {loadError && (
        <div style={{ color: '#c0392b', marginBottom: 8 }}>{loadError}</div>
      )}
      <div style={{ marginBottom: 8 }}>
        <label>
          {t('remotePacs.selectPacs')}{' '}
          <select
            value={selectedPacs}
            onChange={e => setSelectedPacs(e.target.value)}
            data-testid="pacs-picker"
          >
            {pacsList.length === 0 && <option value="">—</option>}
            {pacsList.map(p => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
        </label>{' '}
        {selectedPacs && <EchoButton pacsId={selectedPacs} />}
      </div>
      <form onSubmit={onSearch} style={{ marginTop: 12 }} data-testid="remote-pacs-search">
        {QUERY_FIELDS.map(f => (
          <input
            key={f}
            placeholder={t(`remotePacs.field.${f}`)}
            value={query[f] || ''}
            onChange={e => setQuery({ ...query, [f]: e.target.value })}
            data-testid={`qr-input-${f}`}
            style={{ marginRight: 6, marginBottom: 6 }}
          />
        ))}
        <button
          type="submit"
          disabled={searching || !selectedPacs}
          data-testid="qr-search-submit"
        >
          {searching ? t('remotePacs.searchBusy') : t('remotePacs.search')}
        </button>
      </form>
      <table
        data-testid="qr-results-table"
        style={{ marginTop: 12, width: '100%' }}
      >
        <thead>
          <tr>
            <th>{t('remotePacs.field.PatientName')}</th>
            <th>{t('remotePacs.field.StudyDate')}</th>
            <th>{t('remotePacs.field.Modality')}</th>
            <th>StudyInstanceUID</th>
            <th></th>
          </tr>
        </thead>
        <tbody>
          {results.map((s, i) => {
            const studyUid =
              extractVal(s, '0020,000d') ||
              extractVal(s, '0020000D') ||
              s.StudyInstanceUID ||
              '';
            return (
              <tr key={studyUid || i}>
                <td>
                  {extractVal(s, '0010,0010') || extractVal(s, '00100010')}
                </td>
                <td>
                  {extractVal(s, '0008,0020') || extractVal(s, '00080020')}
                </td>
                <td>
                  {extractVal(s, '0008,0061') || extractVal(s, '00080061')}
                </td>
                <td>{studyUid}</td>
                <td>
                  <button
                    onClick={() => onRetrieve(studyUid)}
                    disabled={!studyUid}
                    data-testid="remote-pacs-retrieve"
                  >
                    {t('remotePacs.retrieve')}
                  </button>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
      <RetrievalJobsList
        jobs={jobs}
        onUpdate={updated =>
          setJobs(prev =>
            prev.map(j => (j.jobId === updated.jobId ? updated : j))
          )
        }
      />
    </div>
  );
};

export default RemotePacsTab;
