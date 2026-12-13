import { Globe } from 'lucide-react';
import { useFarmerI18n, type FarmerLang } from '../i18n/translations';

export function LanguageSelector() {
  const { lang, setLang } = useFarmerI18n();

  const options: Array<{ code: FarmerLang; label: string }> = [
    { code: 'en', label: 'EN' },
    { code: 'hi', label: 'हिं' },
    { code: 'mr', label: 'म' },
  ];

  return (
    <div className="inline-flex items-center gap-1 bg-gray-100 border border-gray-200 rounded-xl p-0.5">
      <Globe className="w-3.5 h-3.5 text-gray-500 ml-1.5" />
      {options.map((opt) => (
        <button
          key={opt.code}
          type="button"
          onClick={() => setLang(opt.code)}
          className={`px-2 py-1 rounded-lg text-[11px] font-bold transition cursor-pointer ${
            lang === opt.code
              ? 'bg-[#0052cc] text-white shadow-2xs'
              : 'text-gray-600 hover:text-[#091e42]'
          }`}
        >
          {opt.label}
        </button>
      ))}
    </div>
  );
}
