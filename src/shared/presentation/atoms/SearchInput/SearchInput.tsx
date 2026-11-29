import { SearchIcon } from 'lucide-react';

import useStateOr from '@/shared/libs/react-hooks/useStateOr';
import { cn } from '@/shared/libs/tailwind/cn';

export default function SearchInput(props: SearchInputProps) {
  const {
    classNameWrapper,
    ariaLabel,
    name,
    defaultValue,
    placeholder,
    value,
    maxLength,
    autoComplete,
    autoCorrect,
    autoCapitalize,
    spellCheck,
    onChange,
    onEnter,
  } = props;

  const [internalValue, setInternalValue] = useStateOr(value);

  const cnWrapper = cn(
    'border rounded-md px-3 min-h-10 bg-white dark:bg-secondary flex items-center gap-2 focus-within:border-accent',
    classNameWrapper,
  );

  return (
    <label className={cnWrapper}>
      <input
        type="text"
        name={name}
        aria-label={ariaLabel}
        className="grow outline-hidden w-full"
        placeholder={placeholder ?? 'Search'}
        value={internalValue ?? defaultValue}
        maxLength={maxLength}
        autoComplete={autoComplete}
        autoCorrect={autoCorrect}
        autoCapitalize={autoCapitalize}
        spellCheck={spellCheck}
        onChange={(e) => {
          setInternalValue(e.target.value);
          onChange?.(e.target.value);
        }}
        onKeyDown={(e) => {
          if (e.key === 'Enter') {
            onEnter?.(internalValue || '');
          }
        }}
      />
      <SearchIcon className="grow" width={16} height={16} aria-hidden />
    </label>
  );
}

interface SearchInputProps {
  classNameWrapper?: string;
  /** Accessible name when no visible label describes the field. */
  ariaLabel?: string;
  name?: string;

  defaultValue?: string;
  value?: string;
  placeholder?: string;
  maxLength?: number;
  autoComplete?: string;
  autoCorrect?: string;
  autoCapitalize?: string;
  spellCheck?: boolean;
  onChange?: (newValue: string) => void;
  onEnter?: (value: string) => void;
}
