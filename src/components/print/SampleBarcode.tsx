import { useEffect, useRef } from 'react';
import JsBarcode from 'jsbarcode';

interface SampleBarcodeProps {
    sampleId: string;
    patientName: string;
    patientAge: string;
    patientGender: string;
    testNames: string[];
    date: string;
}

export default function SampleBarcode({
    sampleId,
    patientName,
    patientAge,
    patientGender,
    testNames,
    date
}: SampleBarcodeProps) {
    const barcodeRef = useRef<SVGSVGElement>(null);

    useEffect(() => {
        if (barcodeRef.current) {
            JsBarcode(barcodeRef.current, sampleId, {
                format: "CODE128",
                width: 1.5,
                height: 40,
                displayValue: true,
                fontSize: 12,
                margin: 0,
            });
        }
    }, [sampleId]);

    return (
        <div className="w-[50mm] min-h-[25mm] bg-white text-black p-2 border border-slate-300 flex flex-col items-center justify-center print:border-none print:m-0 print:p-0">
            <div className="text-[10px] w-full flex justify-between font-semibold leading-tight mb-1 truncate">
                <span className="truncate pr-1">{patientName}</span>
                <span className="shrink-0">{patientAge}/{patientGender.charAt(0)}</span>
            </div>

            <svg ref={barcodeRef} className="max-w-full h-auto"></svg>

            <div className="text-[9px] w-full flex justify-between leading-tight mt-1 truncate">
                <span className="truncate pr-1">{testNames.join(', ')}</span>
                <span className="shrink-0">{date}</span>
            </div>
        </div>
    );
}
