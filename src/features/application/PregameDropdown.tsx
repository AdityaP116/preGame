import { useState, useRef, useEffect, useCallback, useId, useMemo, memo } from 'react';
import { soundManager } from '../../lib/soundManager';

export interface DropdownOption {
  value: string;
  label: string;
}

interface PregameDropdownProps {
  id?: string;
  name: string;
  value: string;
  options: (string | DropdownOption)[];
  placeholder?: string;
  disabled?: boolean;
  hasError?: boolean;
  ariaRequired?: boolean;
  onChange: (e: { target: { name: string; value: string; type: string } }) => void;
  className?: string;
}

export const PregameDropdown = memo(function PregameDropdown({
  id: customId,
  name,
  value,
  options,
  placeholder = 'Select an option',
  disabled = false,
  hasError = false,
  ariaRequired = false,
  onChange,
  className = '',
}: PregameDropdownProps) {
  const generatedId = useId();
  const id = customId || generatedId;
  const listboxId = `${id}-listbox`;

  const [isOpen, setIsOpen] = useState(false);
  const [highlightedIndex, setHighlightedIndex] = useState<number>(-1);
  const containerRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const listRef = useRef<HTMLUListElement>(null);

  // Normalize options to { value, label } - memoized to prevent re-mapping
  const normalizedOptions = useMemo(
    () =>
      options.map((opt) =>
        typeof opt === 'string' ? { value: opt, label: opt } : opt
      ),
    [options]
  );

  const selectedOption = useMemo(
    () => normalizedOptions.find((opt) => opt.value === value),
    [normalizedOptions, value]
  );
  const selectedIndex = useMemo(
    () => normalizedOptions.findIndex((opt) => opt.value === value),
    [normalizedOptions, value]
  );

  // Toggle open
  const toggleDropdown = useCallback(() => {
    if (disabled) return;
    soundManager.playButtonClick();
    setIsOpen((prev) => {
      const next = !prev;
      if (next) {
        setHighlightedIndex(selectedIndex >= 0 ? selectedIndex : 0);
      }
      return next;
    });
  }, [disabled, selectedIndex]);

  // Close dropdown
  const closeDropdown = useCallback(() => {
    setIsOpen(false);
    setHighlightedIndex(-1);
  }, []);

  // Select an option
  const selectOption = useCallback(
    (optValue: string) => {
      soundManager.playButtonClick();
      onChange({
        target: {
          name,
          value: optValue,
          type: 'select',
        },
      });
      closeDropdown();
      triggerRef.current?.focus();
    },
    [name, onChange, closeDropdown]
  );

  // Click outside & Escape key listeners
  useEffect(() => {
    if (!isOpen) return;

    const handlePointerDownOutside = (e: MouseEvent | TouchEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        closeDropdown();
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        closeDropdown();
        triggerRef.current?.focus();
      }
    };

    document.addEventListener('mousedown', handlePointerDownOutside);
    document.addEventListener('touchstart', handlePointerDownOutside);
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      document.removeEventListener('mousedown', handlePointerDownOutside);
      document.removeEventListener('touchstart', handlePointerDownOutside);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, closeDropdown]);

  // Scroll active/highlighted item into view when open
  useEffect(() => {
    if (isOpen && listRef.current && highlightedIndex >= 0) {
      const items = listRef.current.children;
      const targetItem = items[highlightedIndex] as HTMLElement | undefined;
      if (targetItem) {
        targetItem.scrollIntoView({ block: 'nearest' });
      }
    }
  }, [isOpen, highlightedIndex]);

  // Keyboard navigation on trigger / listbox
  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (disabled) return;

    if (normalizedOptions.length === 0) return;

    if (!isOpen) {
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp' || e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        setIsOpen(true);
        setHighlightedIndex(selectedIndex >= 0 ? selectedIndex : 0);
      }
      return;
    }

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setHighlightedIndex((prev) => (prev < normalizedOptions.length - 1 ? prev + 1 : 0));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setHighlightedIndex((prev) => (prev > 0 ? prev - 1 : normalizedOptions.length - 1));
    } else if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      if (highlightedIndex >= 0 && highlightedIndex < normalizedOptions.length) {
        selectOption(normalizedOptions[highlightedIndex].value);
      }
    } else if (e.key === 'Tab') {
      closeDropdown();
    } else if (e.key.length === 1 && /[a-zA-Z0-9]/.test(e.key)) {
      // Type-to-jump support
      const char = e.key.toLowerCase();
      const matchIdx = normalizedOptions.findIndex((opt) => opt.label.toLowerCase().startsWith(char));
      if (matchIdx >= 0) {
        setHighlightedIndex(matchIdx);
      }
    }
  };

  return (
    <div
      ref={containerRef}
      className={`pregame-dropdown-wrapper ${className}`}
      onKeyDown={handleKeyDown}
    >
      {/* Trigger Button */}
      <button
        ref={triggerRef}
        type="button"
        id={id}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        aria-controls={listboxId}
        aria-required={ariaRequired}
        disabled={disabled}
        onClick={toggleDropdown}
        className={`pregame-dropdown-trigger ${isOpen ? 'is-open' : ''} ${
          hasError ? 'is-error' : ''
        } ${selectedOption ? 'has-value' : ''}`}
      >
        <span className="pregame-dropdown-label">
          {selectedOption ? selectedOption.label : placeholder}
        </span>
        <svg
          className={`pregame-dropdown-chevron ${isOpen ? 'is-open' : ''}`}
          width="12"
          height="12"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <polyline points="6 9 12 15 18 9" />
        </svg>
      </button>

      {/* Dropdown Panel */}
      {isOpen && (
        <ul
          ref={listRef}
          id={listboxId}
          role="listbox"
          tabIndex={-1}
          aria-activedescendant={
            highlightedIndex >= 0 ? `${id}-opt-${highlightedIndex}` : undefined
          }
          className="pregame-dropdown-menu"
        >
          {normalizedOptions.length === 0 ? (
            <li className="pregame-dropdown-empty">No options available</li>
          ) : (
            normalizedOptions.map((opt, idx) => {
              const isSelected = opt.value === value;
              const isHighlighted = idx === highlightedIndex;

              return (
                <li
                  key={opt.value || `opt-${idx}`}
                  id={`${id}-opt-${idx}`}
                  role="option"
                  aria-selected={isSelected}
                  className={`pregame-dropdown-item ${isSelected ? 'is-selected' : ''} ${
                    isHighlighted ? 'is-highlighted' : ''
                  }`}
                  onClick={() => selectOption(opt.value)}
                  onMouseEnter={() => setHighlightedIndex(idx)}
                >
                  <span className="pregame-dropdown-item-text">{opt.label}</span>
                  {isSelected && (
                    <span className="pregame-dropdown-item-indicator" aria-hidden="true" />
                  )}
                </li>
              );
            })
          )}
        </ul>
      )}
    </div>
  );
});
