"use client";

import React, {
  forwardRef,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from "react";
import { Check, ChevronDown, Search } from "lucide-react";

export interface SelectOption {
  label: string;
  value: string;
  disabled?: boolean;
}

export interface SelectDropdownChangeEvent {
  target: { value: string; name?: string };
  currentTarget: { value: string; name?: string };
}

export interface SelectDropdownProps
  extends Omit<
    React.ButtonHTMLAttributes<HTMLButtonElement>,
    "children" | "defaultValue" | "onChange" | "value"
  > {
  label?: string;
  options: SelectOption[];
  placeholder?: string;
  error?: string;
  helperText?: string;
  containerClassName?: string;
  value?: string;
  defaultValue?: string;
  name?: string;
  required?: boolean;
  form?: string;
  searchable?: boolean;
  searchPlaceholder?: string;
  onChange?: (event: SelectDropdownChangeEvent) => void;
}

function findEnabledOptionIndex(
  options: SelectOption[],
  start: number,
  direction: 1 | -1,
): number {
  if (options.length === 0) return -1;
  for (let offset = 0; offset < options.length; offset += 1) {
    const index = (start + direction * offset + options.length * 2) % options.length;
    if (!options[index].disabled) return index;
  }
  return -1;
}

export const SelectDropdown = forwardRef<
  HTMLButtonElement,
  SelectDropdownProps
>(
  (
    {
      label,
      options,
      placeholder,
      error,
      helperText,
      className = "",
      containerClassName = "",
      id,
      disabled,
      value,
      defaultValue,
      name,
      required = false,
      form,
      searchable,
      searchPlaceholder = "Search options",
      onChange,
      onClick,
      onKeyDown,
      ...buttonProps
    },
    forwardedRef,
  ) => {
    const generatedId = useId();
    const triggerId = id ?? generatedId;
    const labelId = `${triggerId}-label`;
    const valueId = `${triggerId}-value`;
    const listboxId = `${triggerId}-listbox`;
    const searchId = `${triggerId}-search`;
    const isControlled = value !== undefined;
    const fallbackValue = placeholder
      ? ""
      : (options.find((option) => !option.disabled)?.value ?? "");
    const [internalValue, setInternalValue] = useState(
      defaultValue ?? fallbackValue,
    );
    const selectedValue = isControlled ? value : internalValue || fallbackValue;
    const [isOpen, setIsOpen] = useState(false);
    const [searchTerm, setSearchTerm] = useState("");
    const [activeIndex, setActiveIndex] = useState(-1);
    const [requiredError, setRequiredError] = useState(false);
    const rootRef = useRef<HTMLDivElement>(null);
    const triggerRef = useRef<HTMLButtonElement>(null);
    const optionRefs = useRef<Array<HTMLDivElement | null>>([]);
    const currentValueRef = useRef(selectedValue);

    currentValueRef.current = selectedValue;

    const visibleOptions = useMemo(() => {
      const query = searchTerm.trim().toLocaleLowerCase();
      if (!query) return options;
      return options.filter((option) =>
        option.label.toLocaleLowerCase().includes(query),
      );
    }, [options, searchTerm]);
    const selectedOption = options.find(
      (option) => option.value === selectedValue,
    );
    const showSearch = searchable ?? options.length > 7;
    const describedBy = [
      error || requiredError ? `${triggerId}-error` : null,
      helperText && !error && !requiredError ? `${triggerId}-helper` : null,
    ]
      .filter(Boolean)
      .join(" ") || undefined;

    const openDropdown = (direction: 1 | -1 = 1) => {
      const selectedIndex = visibleOptions.findIndex(
        (option) => option.value === selectedValue && !option.disabled,
      );
      setActiveIndex(
        selectedIndex >= 0
          ? selectedIndex
          : findEnabledOptionIndex(
              visibleOptions,
              direction > 0 ? 0 : visibleOptions.length - 1,
              direction,
            ),
      );
      setSearchTerm("");
      setIsOpen(true);
    };

    const closeDropdown = (returnFocus = false) => {
      setIsOpen(false);
      setSearchTerm("");
      if (returnFocus) requestAnimationFrame(() => triggerRef.current?.focus());
    };

    const selectOption = (option: SelectOption) => {
      if (option.disabled) return;
      if (!isControlled) setInternalValue(option.value);
      onChange?.({
        target: { value: option.value, name },
        currentTarget: { value: option.value, name },
      });
      setRequiredError(false);
      closeDropdown(true);
    };

    useEffect(() => {
      if (!isOpen) return;
      const activeOption = optionRefs.current[activeIndex];
      activeOption?.focus();
      activeOption?.scrollIntoView({ block: "nearest" });
    }, [isOpen, activeIndex, visibleOptions]);

    useEffect(() => {
      if (!isOpen) return;
      const handlePointerDown = (event: PointerEvent) => {
        if (
          event.target instanceof Node &&
          !rootRef.current?.contains(event.target)
        ) {
          closeDropdown();
        }
      };
      document.addEventListener("pointerdown", handlePointerDown);
      return () => document.removeEventListener("pointerdown", handlePointerDown);
    }, [isOpen]);

    useEffect(() => {
      const ownerForm =
        form
          ? document.getElementById(form) instanceof HTMLFormElement
            ? (document.getElementById(form) as HTMLFormElement)
            : null
          : triggerRef.current?.form;
      if (!required || disabled || !ownerForm) return;

      const handleSubmit = (event: Event) => {
        if (currentValueRef.current) return;
        event.preventDefault();
        event.stopPropagation();
        setRequiredError(true);
        const selectedIndex = options.findIndex(
          (option) => option.value === currentValueRef.current && !option.disabled,
        );
        setActiveIndex(
          selectedIndex >= 0
            ? selectedIndex
            : findEnabledOptionIndex(options, 0, 1),
        );
        setSearchTerm("");
        setIsOpen(true);
        requestAnimationFrame(() => triggerRef.current?.focus());
      };
      ownerForm.addEventListener("submit", handleSubmit, true);
      return () => ownerForm.removeEventListener("submit", handleSubmit, true);
    }, [disabled, form, options, required]);

    const handleTriggerKeyDown = (
      event: React.KeyboardEvent<HTMLButtonElement>,
    ) => {
      onKeyDown?.(event);
      if (event.defaultPrevented) return;
      if (event.key === "ArrowDown" || event.key === "ArrowUp") {
        event.preventDefault();
        if (!isOpen) openDropdown(event.key === "ArrowDown" ? 1 : -1);
      } else if (event.key === "Escape" && isOpen) {
        event.preventDefault();
        closeDropdown(true);
      }
    };

    const handleListKeyDown = (
      event: React.KeyboardEvent<HTMLDivElement>,
    ) => {
      if (event.key === "Escape") {
        event.preventDefault();
        closeDropdown(true);
      } else if (event.key === "ArrowDown" || event.key === "ArrowUp") {
        event.preventDefault();
        const direction = event.key === "ArrowDown" ? 1 : -1;
        const start =
          activeIndex < 0
            ? direction > 0
              ? 0
              : visibleOptions.length - 1
            : activeIndex + direction;
        setActiveIndex(findEnabledOptionIndex(visibleOptions, start, direction));
      } else if (event.key === "Home" || event.key === "End") {
        event.preventDefault();
        const start = event.key === "Home" ? 0 : visibleOptions.length - 1;
        setActiveIndex(
          findEnabledOptionIndex(
            visibleOptions,
            start,
            event.key === "Home" ? 1 : -1,
          ),
        );
      } else if (event.key === "Enter" || event.key === " ") {
        const activeOption = visibleOptions[activeIndex];
        if (activeOption) {
          event.preventDefault();
          selectOption(activeOption);
        }
      }
    };

    const handleSearchKeyDown = (
      event: React.KeyboardEvent<HTMLInputElement>,
    ) => {
      if (event.key === "Escape") {
        event.preventDefault();
        closeDropdown(true);
      } else if (event.key === "ArrowDown" || event.key === "ArrowUp") {
        event.preventDefault();
        const direction = event.key === "ArrowDown" ? 1 : -1;
        const index = findEnabledOptionIndex(
          visibleOptions,
          direction > 0 ? 0 : visibleOptions.length - 1,
          direction,
        );
        setActiveIndex(index);
        optionRefs.current[index]?.focus();
      } else if (event.key === "Enter") {
        event.preventDefault();
        const activeOption = visibleOptions[activeIndex];
        if (activeOption) selectOption(activeOption);
      }
    };

    return (
      <div
        ref={rootRef}
        className={`relative flex w-full flex-col gap-1.5 ${containerClassName}`}
      >
        {label && (
          <label
            id={labelId}
            htmlFor={triggerId}
            className="select-none text-sm font-medium text-foreground"
          >
            {label}
          </label>
        )}

        <input
          type="hidden"
          name={name}
          value={selectedValue}
          disabled={disabled}
          form={form}
        />
        <button
          {...buttonProps}
          ref={(element) => {
            triggerRef.current = element;
            if (typeof forwardedRef === "function") forwardedRef(element);
            else if (forwardedRef) forwardedRef.current = element;
          }}
          id={triggerId}
          type="button"
          disabled={disabled}
          role="combobox"
          aria-haspopup="listbox"
          aria-expanded={isOpen}
          aria-controls={listboxId}
          aria-labelledby={
            buttonProps["aria-label"] || !label
              ? undefined
              : `${labelId} ${valueId}`
          }
          aria-describedby={describedBy}
          aria-required={required || buttonProps["aria-required"] || undefined}
          aria-invalid={Boolean(error || requiredError) || undefined}
          onClick={(event) => {
            onClick?.(event);
            if (event.defaultPrevented) return;
            if (isOpen) closeDropdown();
            else openDropdown();
          }}
          onKeyDown={handleTriggerKeyDown}
          className={[
            "flex min-h-12 w-full items-center justify-between gap-3 rounded-xl border",
            "bg-background px-3.5 text-left text-[16px] leading-normal text-foreground",
            "outline-none transition-colors touch-manipulation",
            "focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-primary/20",
            error || requiredError
              ? "border-tertiary focus-visible:ring-tertiary/25"
              : "border-border",
            selectedOption ? "text-foreground" : "text-muted",
            disabled ? "cursor-not-allowed bg-surface opacity-50" : "",
            className,
          ].join(" ")}
        >
          <span id={valueId} className="min-w-0 flex-1 truncate">
            {selectedOption?.label ??
              placeholder ??
              (options.length ? "Select an option" : "No options available")}
          </span>
          <ChevronDown
            size={18}
            className={`shrink-0 text-muted transition-transform ${isOpen ? "rotate-180" : ""}`}
            aria-hidden="true"
          />
        </button>

        {isOpen && (
          <div
            className="absolute inset-x-0 top-full z-50 mt-2 overflow-hidden rounded-xl border border-border bg-background shadow-xl"
            onKeyDown={handleListKeyDown}
          >
            {showSearch && (
              <div className="border-b border-border p-2">
                <div className="relative">
                  <Search
                    size={16}
                    className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted"
                    aria-hidden="true"
                  />
                  <input
                    id={searchId}
                    type="search"
                    value={searchTerm}
                    onChange={(event) => {
                      setSearchTerm(event.target.value);
                      setActiveIndex(-1);
                    }}
                    onKeyDown={handleSearchKeyDown}
                    placeholder={searchPlaceholder}
                    aria-label={searchPlaceholder}
                    className="min-h-11 w-full rounded-lg border border-border bg-surface pl-9 pr-3 text-[16px] text-foreground outline-none placeholder:text-muted focus:border-primary focus:ring-2 focus:ring-primary/20"
                  />
                </div>
              </div>
            )}
            <div
              id={listboxId}
              role="listbox"
              aria-label={label ?? buttonProps["aria-label"] ?? "Options"}
              aria-activedescendant={
                activeIndex >= 0
                  ? `${triggerId}-option-${activeIndex}`
                  : undefined
              }
              className="max-h-72 overflow-y-auto overscroll-contain p-1.5 [-webkit-overflow-scrolling:touch] [touch-action:pan-y]"
            >
              {visibleOptions.length > 0 ? (
                visibleOptions.map((option, index) => (
                  <div
                    key={option.value}
                    ref={(element) => {
                      optionRefs.current[index] = element;
                    }}
                    id={`${triggerId}-option-${index}`}
                    role="option"
                    aria-selected={option.value === selectedValue}
                    aria-disabled={option.disabled || undefined}
                    tabIndex={option.disabled ? -1 : 0}
                    onFocus={() => setActiveIndex(index)}
                    onMouseMove={() => {
                      if (!option.disabled) setActiveIndex(index);
                    }}
                    onClick={() => selectOption(option)}
                    className={[
                      "flex min-h-11 cursor-pointer items-center justify-between gap-3 rounded-lg px-3",
                      "text-[16px] text-foreground outline-none transition-colors",
                      index % 2 === 0 ? "bg-background" : "bg-surface/50",
                      option.disabled
                        ? "cursor-not-allowed opacity-45"
                        : "hover:bg-surface focus:bg-surface",
                      activeIndex === index ? "bg-surface" : "",
                      option.value === selectedValue
                        ? "font-medium text-primary"
                        : "",
                    ].join(" ")}
                  >
                    <span className="min-w-0 flex-1 wrap-break-word">
                      {option.label}
                    </span>
                    {option.value === selectedValue && (
                      <Check
                        size={17}
                        className="shrink-0 text-primary"
                        aria-hidden="true"
                      />
                    )}
                  </div>
                ))
              ) : (
                <p className="px-3 py-4 text-sm text-muted">
                  No matching options.
                </p>
              )}
            </div>
          </div>
        )}

        {error || requiredError ? (
          <p
            id={`${triggerId}-error`}
            role="alert"
            className="text-xs font-medium text-tertiary"
          >
            {error ?? "Please choose an option."}
          </p>
        ) : helperText ? (
          <p id={`${triggerId}-helper`} className="text-xs text-muted">
            {helperText}
          </p>
        ) : null}
      </div>
    );
  },
);

SelectDropdown.displayName = "SelectDropdown";
