import { forwardRef, useEffect, useRef } from 'react';
import JsBarcode from 'jsbarcode';
import { useSettingsStore } from '@/store/settingsStore';

// ─── Types ────────────────────────────────────────────────────────────────────

export interface ReportData {
    patientName: string;
    patientId: string;
    patientAge?: string;
    patientGender?: string;
    referredBy?: string;
    sampleId: string;
    testName: string;
    testCode: string;
    category: string;
    sampleType: string;
    reportDate: string;
    // For generic tests
    parameters?: {
        name: string;
        result: string;
        unit: string;
        referenceRange: string;
        status: 'normal' | 'abnormal' | 'critical';
    }[];
    // For CAG reports
    cagFields?: { label: string; value: string; category: string }[];
    // Common conclusion fields (all report types)
    comment?: string;
    recommendation?: string;
}

// ─── Component ────────────────────────────────────────────────────────────────

const LabReportPrint = forwardRef<HTMLDivElement, { data: ReportData | null }>(
    ({ data }, ref) => {
        const barcodeRef = useRef<SVGSVGElement>(null);
        const { centerInfo } = useSettingsStore();

        useEffect(() => {
            if (data && barcodeRef.current) {
                JsBarcode(barcodeRef.current, data.sampleId, {
                    format: 'CODE128',
                    width: 1.2,
                    height: 35,
                    displayValue: true,
                    fontSize: 10,
                    margin: 0,
                    textMargin: 2,
                });
            }
        }, [data]);

        if (!data) return null;

        const isCag = !!data.cagFields;

        return (
            <div
                ref={ref}
                className="bg-white text-black font-sans"
                style={{ width: '210mm', minHeight: '297mm', padding: '12mm 15mm', fontSize: '11px', lineHeight: '1.5' }}
            >
                {/* ──── Header / Letterhead ──── */}
                <div style={{ borderBottom: '2px solid #0f766e', paddingBottom: '8px', marginBottom: '10px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                        <div>
                            <div style={{ fontSize: '20px', fontWeight: 800, color: '#0f766e', letterSpacing: '-0.5px' }}>
                                {centerInfo.nameEn}
                            </div>
                            <div style={{ fontSize: '13px', color: '#475569', fontWeight: 500, marginTop: '1px' }}>
                                {centerInfo.nameBn}
                            </div>
                            <div style={{ fontSize: '10px', color: '#64748b', marginTop: '3px' }}>
                                {centerInfo.address}
                            </div>
                            <div style={{ fontSize: '10px', color: '#64748b' }}>
                                Phone: {centerInfo.phone} | Reg: {centerInfo.bmdcReg} | {centerInfo.labAccreditation}
                            </div>
                        </div>
                        <div style={{ textAlign: 'right' }}>
                            <svg ref={barcodeRef} />
                        </div>
                    </div>
                </div>

                {/* ──── Report Title ──── */}
                <div style={{ textAlign: 'center', margin: '6px 0 10px', padding: '5px 0', backgroundColor: '#f0fdf4', border: '1px solid #bbf7d0', borderRadius: '4px' }}>
                    <span style={{ fontSize: '14px', fontWeight: 700, color: '#166534', textTransform: 'uppercase', letterSpacing: '2px' }}>
                        {isCag ? 'Coronary Angiogram Report' : 'Laboratory Test Report'}
                    </span>
                </div>

                {/* ──── Patient Info Grid ──── */}
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '4px 24px', marginBottom: '12px', padding: '8px 10px', backgroundColor: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '4px' }}>
                    <InfoRow label="Patient Name" value={data.patientName} bold />
                    <InfoRow label="Patient ID" value={data.patientId} />
                    <InfoRow label="Age / Gender" value={`${data.patientAge || 'N/A'} / ${data.patientGender || 'N/A'}`} />
                    <InfoRow label="Sample ID" value={data.sampleId} />
                    <InfoRow label="Test Name" value={data.testName} bold />
                    <InfoRow label="Category" value={data.category} />
                    <InfoRow label="Sample Type" value={data.sampleType} />
                    <InfoRow label="Report Date" value={data.reportDate} />
                    {data.referredBy && <InfoRow label="Referred By" value={data.referredBy} />}
                </div>

                {/* ──── Results Table (Generic Tests) ──── */}
                {data.parameters && data.parameters.length > 0 && (
                    <table style={{ width: '100%', borderCollapse: 'collapse', marginBottom: '16px' }}>
                        <thead>
                            <tr style={{ backgroundColor: '#0f766e', color: '#fff' }}>
                                <th style={thStyle}>Sl#</th>
                                <th style={{ ...thStyle, textAlign: 'left' }}>Parameter</th>
                                <th style={thStyle}>Result</th>
                                <th style={thStyle}>Unit</th>
                                <th style={thStyle}>Reference Range</th>
                            </tr>
                        </thead>
                        <tbody>
                            {data.parameters.map((p, i) => (
                                <tr key={i} style={{ backgroundColor: i % 2 === 0 ? '#fff' : '#f8fafc' }}>
                                    <td style={{ ...tdStyle, textAlign: 'center', width: '30px', color: '#94a3b8' }}>{i + 1}</td>
                                    <td style={{ ...tdStyle, fontWeight: 600 }}>{p.name}</td>
                                    <td style={{
                                        ...tdStyle,
                                        textAlign: 'center',
                                        fontWeight: 700,
                                        color: p.status === 'critical' ? '#dc2626' : p.status === 'abnormal' ? '#d97706' : '#0f172a',
                                    }}>
                                        {p.result || '-'}
                                        {p.status === 'critical' && ' ⚠'}
                                        {p.status === 'abnormal' && ' ↑'}
                                    </td>
                                    <td style={{ ...tdStyle, textAlign: 'center', color: '#64748b' }}>{p.unit || '-'}</td>
                                    <td style={{ ...tdStyle, textAlign: 'center', color: '#64748b' }}>{p.referenceRange || 'N/A'}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                )}

                {/* ──── CAG Report Table ──── */}
                {isCag && data.cagFields && (
                    <>
                        {(['procedure', 'vessel', 'summary'] as const).map(cat => {
                            const fields = data.cagFields!.filter(f => f.category === cat);
                            if (fields.length === 0) return null;
                            const catLabel = cat === 'procedure' ? 'Procedure Details' : cat === 'vessel' ? 'Angiographic Findings' : 'Conclusion & Recommendation';
                            return (
                                <div key={cat} style={{ marginBottom: '10px' }}>
                                    <div style={{ backgroundColor: '#0f766e', color: '#fff', padding: '4px 10px', fontSize: '11px', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '1px', borderRadius: '2px 2px 0 0' }}>
                                        {catLabel}
                                    </div>
                                    <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                                        <tbody>
                                            {fields.map((f, i) => (
                                                <tr key={i} style={{ backgroundColor: i % 2 === 0 ? '#fff' : '#f8fafc' }}>
                                                    <td style={{ ...tdStyle, width: '30px', textAlign: 'center', color: '#94a3b8', fontWeight: 500 }}>
                                                        {i + 1}
                                                    </td>
                                                    <td style={{ ...tdStyle, width: '140px', fontWeight: 700, color: '#334155' }}>
                                                        {f.label}
                                                    </td>
                                                    <td style={{ ...tdStyle, color: '#0f172a' }}>
                                                        {f.value || <span style={{ color: '#cbd5e1' }}>—</span>}
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            );
                        })}
                    </>
                )}

                {/* ──── Conclusion (common for all non-CAG reports) ──── */}
                {!isCag && (data.comment || data.recommendation) && (
                    <div style={{ marginBottom: '12px', marginTop: '8px' }}>
                        <div style={{ backgroundColor: '#0f766e', color: '#fff', padding: '4px 10px', fontSize: '11px', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '1px', borderRadius: '2px 2px 0 0' }}>
                            Conclusion
                        </div>
                        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                            <tbody>
                                {data.comment && (
                                    <tr style={{ backgroundColor: '#fff' }}>
                                        <td style={{ ...tdStyle, width: '140px', fontWeight: 700, color: '#334155' }}>Comment</td>
                                        <td style={{ ...tdStyle, color: '#0f172a' }}>{data.comment}</td>
                                    </tr>
                                )}
                                {data.recommendation && (
                                    <tr style={{ backgroundColor: '#f8fafc' }}>
                                        <td style={{ ...tdStyle, width: '140px', fontWeight: 700, color: '#334155' }}>Recommendation</td>
                                        <td style={{ ...tdStyle, color: '#0f172a' }}>{data.recommendation}</td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                )}

                {/* ──── Signature Section ──── */}
                <div style={{ marginTop: '40px', display: 'flex', justifyContent: 'space-between', paddingTop: '10px' }}>
                    <div style={{ textAlign: 'center' }}>
                        <div style={{ borderTop: '1px solid #94a3b8', width: '180px', paddingTop: '4px' }}>
                            <div style={{ fontSize: '10px', fontWeight: 600, color: '#334155' }}>Lab Technologist</div>
                            <div style={{ fontSize: '9px', color: '#94a3b8' }}>Date & Signature</div>
                        </div>
                    </div>
                    <div style={{ textAlign: 'center' }}>
                        <div style={{ borderTop: '1px solid #94a3b8', width: '180px', paddingTop: '4px' }}>
                            <div style={{ fontSize: '10px', fontWeight: 600, color: '#334155' }}>Verified By</div>
                            <div style={{ fontSize: '9px', color: '#94a3b8' }}>Pathologist / Consultant</div>
                        </div>
                    </div>
                </div>

                {/* ──── Footer / Disclaimer ──── */}
                <div style={{ marginTop: '24px', borderTop: '1px solid #e2e8f0', paddingTop: '8px', fontSize: '8px', color: '#94a3b8', textAlign: 'center', lineHeight: '1.4' }}>
                    {centerInfo.disclaimerText}
                    <br />
                    <span style={{ fontWeight: 600 }}>*** End of Report ***</span>
                </div>
            </div>
        );
    }
);

LabReportPrint.displayName = 'LabReportPrint';
export default LabReportPrint;

// ─── Helpers ──────────────────────────────────────────────────────────────────

function InfoRow({ label, value, bold }: { label: string; value: string; bold?: boolean }) {
    return (
        <div style={{ display: 'flex', gap: '6px', fontSize: '11px' }}>
            <span style={{ color: '#64748b', minWidth: '100px', flexShrink: 0 }}>{label}:</span>
            <span style={{ color: '#0f172a', fontWeight: bold ? 700 : 500 }}>{value}</span>
        </div>
    );
}

const thStyle: React.CSSProperties = {
    padding: '6px 10px',
    fontSize: '10px',
    fontWeight: 700,
    textTransform: 'uppercase',
    letterSpacing: '0.5px',
    textAlign: 'center',
    borderBottom: '2px solid #0f766e',
};

const tdStyle: React.CSSProperties = {
    padding: '6px 10px',
    fontSize: '11px',
    borderBottom: '1px solid #e2e8f0',
};
