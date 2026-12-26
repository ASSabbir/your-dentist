'use client';
import { useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { store } from '@/lib/datastore';

export function DataPage() {
  const [msg, setMsg] = useState('');
  const qc = useQueryClient();
  return (
    <div className="card">
      <p style={{ marginBottom: 12 }}>
        The website and dashboard on different subdomains keep separate browser storage. Use
        export/import to move demo data until the backend is connected.
      </p>
      <button
        className="b"
        onClick={async () => {
          const blob = new Blob([JSON.stringify(await store.exportAll())], {
            type: 'application/json',
          });
          const l = document.createElement('a');
          l.href = URL.createObjectURL(blob);
          l.download = 'yd-demo.json';
          l.click();
        }}
      >
        Export JSON
      </button>
      <label className="b" style={{ display: 'inline-block', cursor: 'pointer' }}>
        Import JSON
        <input
          hidden
          type="file"
          accept=".json"
          onChange={async (e) => {
            try {
              await store.importAll(JSON.parse(await e.target.files[0].text()));
              qc.invalidateQueries();
              setMsg('Imported.');
            } catch {
              setMsg('Invalid file.');
            }
          }}
        />
      </label>
      <button
        className="b o"
        onClick={async () => {
          if (confirm('Replace everything with the sample demo data?')) {
            await store.resetDemo();
            qc.invalidateQueries();
            setMsg('Sample demo data loaded.');
          }
        }}
      >
        Load sample demo data
      </button>
      <button
        className="b o"
        onClick={async () => {
          if (
            confirm(
              'Delete ALL patients, appointments, invoices and records and start clean? Doctors, branches, services and settings are kept.',
            )
          ) {
            await store.clearAll();
            qc.invalidateQueries();
            setMsg('Everything cleared. You are starting clean.');
          }
        }}
      >
        Clear all data (start clean)
      </button>
      <p className="ok">{msg}</p>
    </div>
  );
}
