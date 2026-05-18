import { forwardRef, useEffect, useRef, type ReactElement, type RefObject } from 'react';
import JsBarcode from 'jsbarcode';
import type { Consultant, ResultTemplate, TemplateField } from '@/db/schema';

export interface ProcedureReportData {
  // Title
  testName: string;

  // Barcode codes (already formatted: e.g. "H260400000123")
  hnCode: string;
  anCode: string;
  rpCode: string;

  // Patient
  patientName: string;
  patientAge: string;
  patientGender: string;

  // Header fields rendered in the right column of the patient info table
  headerEntries: { label: string; value: string }[];

  // Optional Ref. Doctor row
  refDoctor?: string;

  // Template body
  template: ResultTemplate;
  values: Record<string, string>;
  comment?: string;
  recommendation?: string;

  // Signature
  consultant?: Consultant | null;
  centerHeader?: { name?: string; address?: string; phone?: string };
}

const ProcedureReportPrint = forwardRef<HTMLDivElement, { data: ProcedureReportData | null }>(
  ({ data }, ref) => {
    const hnRef = useRef<SVGSVGElement>(null);
    const anRef = useRef<SVGSVGElement>(null);
    const rpRef = useRef<SVGSVGElement>(null);

    useEffect(() => {
      if (!data) return;
      const opts = { format: 'CODE128', width: 1.2, height: 32, displayValue: true, fontSize: 9, margin: 0 } as const;
      try {
        if (hnRef.current) JsBarcode(hnRef.current, data.hnCode, opts);
        if (anRef.current) JsBarcode(anRef.current, data.anCode, opts);
        if (rpRef.current) JsBarcode(rpRef.current, data.rpCode, opts);
      } catch {
        /* invalid barcode input — skip silently */
      }
    }, [data]);

    if (!data) return null;

    const { template, values } = data;

    // Split fields per section into "narrative" (single textarea) vs "table" (everything else).
    const renderSection = (sectionId: string, title: string, fields: TemplateField[]) => {
      const visible = fields.filter((f) => (values[f.id] ?? '').trim() !== '');
      const useNarrative =
        visible.length === 1 && visible[0].type === 'textarea';
      return (
        <div className="mt-3" key={sectionId}>
          <h3 className="text-[13px] font-bold text-[#1e3a8a] underline mb-1">{title} :</h3>
          {useNarrative ? (
            <div className="border border-black px-2 py-1.5 text-[11px] text-[#1e3a8a] whitespace-pre-wrap leading-relaxed">
              {values[visible[0].id]}
            </div>
          ) : (
            <table className="w-full border-collapse text-[11px]">
              <tbody>
                {(visible.length ? visible : fields).map((f) => (
                  <tr key={f.id}>
                    <td className="border border-black px-2 py-1 w-1/3 font-semibold">
                      {f.label}
                    </td>
                    <td className="border border-black px-2 py-1 text-[#1e3a8a]">
                      :{f.unit ? ` ${values[f.id] || '—'} ${f.unit}` : ` ${values[f.id] || '—'}`}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      );
    };

    return (
      <div
        ref={ref}
        className="bg-white text-black mx-auto"
        style={{
          width: '210mm',
          minHeight: '297mm',
          padding: '15mm',
          fontFamily: 'Inter, Arial, sans-serif',
          fontSize: '12px',
          boxSizing: 'border-box',
          display: 'flex',
          flexDirection: 'column',
        }}
      >
        {/* Optional center header line */}
        {data.centerHeader?.name && (
          <div className="text-center mb-2">
            <div className="font-bold text-sm">{data.centerHeader.name}</div>
            {data.centerHeader.address && (
              <div className="text-[10px] text-slate-700">{data.centerHeader.address}</div>
            )}
            {data.centerHeader.phone && (
              <div className="text-[10px] text-slate-700">{data.centerHeader.phone}</div>
            )}
          </div>
        )}

        {/* Title */}
        <h1 className="text-center text-[15px] font-bold underline mb-2">{data.testName}</h1>

        {/* Three barcodes */}
        <div className="grid grid-cols-3 gap-4 mb-3 items-end">
          <BarcodeCol label="HN :" svgRef={hnRef} />
          <BarcodeCol label="AN :" svgRef={anRef} />
          <BarcodeCol label="RP :" svgRef={rpRef} />
        </div>

        {/* Patient info table */}
        <table className="w-full border-collapse text-[11px]">
          <tbody>
            {(() => {
              const leftRows: { label: string; value: string }[] = [
                { label: 'Patient Name', value: `: ${data.patientName}` },
                { label: 'Age', value: `: ${data.patientAge}` },
                ...(data.consultant
                  ? [{ label: 'Consultant', value: `: ${data.consultant.name}` }]
                  : []),
                ...(data.refDoctor ? [{ label: 'Ref. Doctor', value: data.refDoctor }] : []),
              ];
              const rightRows = data.headerEntries
                .filter((e) => e.label.toLowerCase() !== 'consultant')
                .map((e) => ({ label: e.label, value: `: ${e.value || '—'}` }));
              // Always include gender on the right column at top
              const rightAll = [
                { label: 'Gender', value: `: ${data.patientGender}` },
                ...rightRows,
              ];
              const max = Math.max(leftRows.length, rightAll.length);
              const rows: ReactElement[] = [];
              for (let i = 0; i < max; i++) {
                const l = leftRows[i];
                const r = rightAll[i];
                rows.push(
                  <tr key={i}>
                    <td className="border border-black px-2 py-1 w-[18%] font-semibold">
                      {l?.label || ''}
                    </td>
                    <td className="border border-black px-2 py-1 w-[32%] text-[#1e3a8a]">
                      {l?.value || ''}
                    </td>
                    <td className="border border-black px-2 py-1 w-[18%] font-semibold">
                      {r?.label || ''}
                    </td>
                    <td className="border border-black px-2 py-1 w-[32%] text-[#1e3a8a]">
                      {r?.value || ''}
                    </td>
                  </tr>,
                );
              }
              return rows;
            })()}
          </tbody>
        </table>

        {/* Sections */}
        {template.sections.map((s) => renderSection(s.id, s.title, s.fields))}

        {/* Conclusion */}
        {template.conclusion.comment && data.comment && (
          <div className="mt-3">
            <h3 className="text-[13px] font-bold text-[#1e3a8a] underline mb-1">Comment :</h3>
            <div className="border border-black px-2 py-1.5 text-[11px] text-[#1e3a8a] whitespace-pre-wrap leading-relaxed">
              {data.comment}
            </div>
          </div>
        )}
        {template.conclusion.recommendation && data.recommendation && (
          <div className="mt-3">
            <h3 className="text-[13px] font-bold text-[#1e3a8a] underline mb-1">Recommendation :</h3>
            <div className="border border-black px-2 py-1.5 text-[11px] text-[#1e3a8a] whitespace-pre-wrap leading-relaxed">
              {data.recommendation}
            </div>
          </div>
        )}

        {/* Spacer pushes signature to the bottom */}
        <div style={{ flex: 1, minHeight: '20mm' }} />

        {/* Signature footer */}
        {data.consultant && (
          <div className="text-[11px] mt-6">
            <div className="font-semibold">Performing Consultant</div>
            <div className="font-bold text-[#1e3a8a] text-sm">{data.consultant.name}</div>
            <div className="text-[#1e3a8a] whitespace-pre-line leading-tight">
              {data.consultant.credentials}
            </div>
            {data.consultant.designation && (
              <div className="text-[#1e3a8a]">{data.consultant.designation}</div>
            )}
            {data.consultant.institution && (
              <div className="text-[#1e3a8a]">{data.consultant.institution}</div>
            )}
          </div>
        )}
      </div>
    );
  },
);

ProcedureReportPrint.displayName = 'ProcedureReportPrint';

export default ProcedureReportPrint;

function BarcodeCol({ label, svgRef }: { label: string; svgRef: RefObject<SVGSVGElement | null> }) {
  return (
    <div>
      <div className="flex items-end gap-2">
        <span className="font-bold text-[11px]">{label}</span>
        <svg ref={svgRef} className="flex-1" />
      </div>
    </div>
  );
}
