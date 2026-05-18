import { createContext, useContext, useState, useCallback, useRef } from 'react';
import type { ReactNode } from 'react';
import { Loader2, Trash2, AlertCircle } from 'lucide-react';

type ConfirmVariant = 'danger' | 'warning' | 'info';

interface ConfirmOptions {
    title: string;
    message: ReactNode;
    confirmLabel?: string;
    cancelLabel?: string;
    variant?: ConfirmVariant;
}

interface ConfirmContextValue {
    confirm: (options: ConfirmOptions) => Promise<boolean>;
}

const ConfirmContext = createContext<ConfirmContextValue | null>(null);

export function useConfirm() {
    const ctx = useContext(ConfirmContext);
    if (!ctx) throw new Error('useConfirm must be used inside <ConfirmDialogProvider>');
    return ctx.confirm;
}

export function ConfirmDialogProvider({ children }: { children: ReactNode }) {
    const [open, setOpen] = useState(false);
    const [options, setOptions] = useState<ConfirmOptions | null>(null);
    const [loading, setLoading] = useState(false);
    const resolveRef = useRef<(value: boolean) => void>(() => { });

    const confirm = useCallback((opts: ConfirmOptions): Promise<boolean> => {
        setOptions(opts);
        setOpen(true);
        setLoading(false);
        return new Promise<boolean>((resolve) => {
            resolveRef.current = resolve;
        });
    }, []);

    const handleConfirm = async () => {
        setLoading(true);
        resolveRef.current(true);
        setOpen(false);
        setLoading(false);
    };

    const handleCancel = () => {
        resolveRef.current(false);
        setOpen(false);
    };

    const variantStyles = {
        danger: { bar: 'bg-rose-500', btn: 'bg-rose-600 hover:bg-rose-700', icon: <Trash2 className="w-5 h-5 text-rose-600" />, iconBg: 'bg-rose-100' },
        warning: { bar: 'bg-amber-500', btn: 'bg-amber-500 hover:bg-amber-600', icon: <AlertCircle className="w-5 h-5 text-amber-600" />, iconBg: 'bg-amber-100' },
        info: { bar: 'bg-blue-500', btn: 'bg-blue-600 hover:bg-blue-700', icon: <AlertCircle className="w-5 h-5 text-blue-600" />, iconBg: 'bg-blue-100' },
    };

    const v = variantStyles[options?.variant ?? 'danger'];

    return (
        <ConfirmContext.Provider value={{ confirm }}>
            {children}

            {open && options && (
                <div className="fixed inset-0 z-[200] bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
                    <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm overflow-hidden">
                        {/* Accent bar */}
                        <div className={`h-1.5 w-full ${v.bar}`} />

                        <div className="p-6 text-center">
                            {/* Icon */}
                            <div className={`w-12 h-12 rounded-full ${v.iconBg} flex items-center justify-center mx-auto mb-4`}>
                                {v.icon}
                            </div>
                            <h3 className="text-lg font-bold text-slate-900">{options.title}</h3>
                            <div className="text-sm text-slate-500 mt-2">{options.message}</div>
                        </div>

                        <div className="px-6 pb-6 flex gap-3">
                            <button
                                type="button"
                                onClick={handleCancel}
                                disabled={loading}
                                className="flex-1 px-4 py-2.5 text-sm font-medium text-slate-600 hover:text-slate-800 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors disabled:opacity-50"
                            >
                                {options.cancelLabel ?? 'Cancel'}
                            </button>
                            <button
                                type="button"
                                onClick={handleConfirm}
                                disabled={loading}
                                className={`flex-1 px-4 py-2.5 text-sm font-semibold text-white rounded-lg transition-colors shadow-sm flex items-center justify-center gap-2 disabled:opacity-70 disabled:cursor-not-allowed ${v.btn}`}
                            >
                                {loading
                                    ? <><Loader2 className="w-4 h-4 animate-spin" /> Loading...</>
                                    : (options.confirmLabel ?? 'Confirm')
                                }
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </ConfirmContext.Provider>
    );
}
