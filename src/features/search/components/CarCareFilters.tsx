"use client";

import { Button } from "../../../components/ui/button";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
} from "../../../components/ui/command";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "../../../components/ui/popover";
import { cn } from "../../../lib/utils";
import { ListFilter } from "lucide-react";
import { nanoid } from "nanoid";
import * as React from "react";
import { AnimateChangeInHeight } from "../../../components/ui/filters";
import Filters from "../../../components/ui/filters";
import { useLanguage } from "../../../contexts/LanguageContext";
import {
  Filter,
  FilterOperator,
  FilterOption,
  FilterType,
  filterViewOptions,
  filterViewToFilterOptions,
} from "../../../components/ui/filters";

interface CarCareFiltersProps {
  filters: Filter[];
  setFilters: React.Dispatch<React.SetStateAction<Filter[]>>;
}

export function CarCareFilters({ filters, setFilters }: CarCareFiltersProps) {
  const { t } = useLanguage();
  const [open, setOpen] = React.useState(false);
  const [selectedView, setSelectedView] = React.useState<FilterType | null>(
    null
  );
  const [commandInput, setCommandInput] = React.useState("");
  const commandInputRef = React.useRef<HTMLInputElement>(null);

  return (
    <div className="flex gap-2 flex-wrap items-center">
      <Filters filters={filters} setFilters={setFilters} />
      {filters.filter((filter) => filter.value?.length > 0).length > 0 && (
        <Button
          variant="outline"
          size="sm"
          className="transition group h-8 text-xs items-center rounded-xl"
          onClick={() => setFilters([])}
        >
          Clear
        </Button>
      )}
      <style>{`
        .filter-cmd [cmdk-item] { color: rgba(28,26,23,0.65) !important; font-size: 13px !important; }
        .filter-cmd [cmdk-item]:hover, .filter-cmd [cmdk-item][aria-selected="true"], .filter-cmd [cmdk-item][data-selected="true"] { background: rgba(28,26,23,0.06) !important; color: #1C1A17 !important; }
        .filter-cmd [cmdk-input] { color: rgba(28,26,23,0.8) !important; font-size: 13px !important; background: transparent !important; }
        .filter-cmd [cmdk-input]::placeholder { color: rgba(28,26,23,0.3) !important; }
        .filter-cmd [cmdk-input-wrapper] { border-bottom: 1px solid rgba(28,26,23,0.08) !important; }
        .filter-cmd [cmdk-separator] { background: rgba(28,26,23,0.06) !important; }
        .filter-cmd [cmdk-empty] { color: rgba(28,26,23,0.35) !important; }
        .filter-cmd [cmdk-group-heading] { color: rgba(28,26,23,0.3) !important; font-size: 10px !important; }
      `}</style>
      <Popover
        open={open}
        onOpenChange={(open) => {
          setOpen(open);
          if (!open) {
            setTimeout(() => {
              setSelectedView(null);
              setCommandInput("");
            }, 200);
          }
        }}
      >
        <PopoverTrigger asChild>
          <Button
            variant="outline"
            role="combobox"
            aria-expanded={open}
            size="sm"
            className={cn(
              "transition group h-8 text-xs items-center rounded-xl flex gap-1.5",
              filters.length > 0 && "w-8 px-0 justify-center"
            )}
          >
            <ListFilter className="size-4 shrink-0 transition-all text-muted-foreground group-hover:text-primary" />
            {!filters.length && t("search.addFilter")}
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-[200px] p-0 rounded-2xl border-0"
          style={{ background: '#F5F1EB', boxShadow: '0 4px 20px rgba(0,0,0,0.1), 0 0 0 1px rgba(28,26,23,0.08)' }}>
          <AnimateChangeInHeight>
            <Command className="filter-cmd" style={{ background: 'transparent' }}>
              <CommandInput
                placeholder={selectedView ? selectedView : "Filter by..."}
                className="h-10 text-sm"
                value={commandInput}
                onInputCapture={(e) => {
                  setCommandInput(e.currentTarget.value);
                }}
                ref={commandInputRef}
              />
              <CommandList>
                <CommandEmpty>{t("search.noResults")}</CommandEmpty>
                {selectedView ? (
                  <CommandGroup>
                    {filterViewToFilterOptions[selectedView].map(
                      (filter: FilterOption) => (
                        <CommandItem
                          className="group text-muted-foreground flex gap-2 items-center cursor-pointer"
                          key={filter.name as string}
                          value={filter.name as string}
                          onSelect={(currentValue) => {
                            setFilters((prev) => {
                              // Check if a filter of this type already exists
                              const existingFilterIndex = prev.findIndex(f => f.type === selectedView);
                              
                              if (existingFilterIndex >= 0) {
                                // Update existing filter
                                const newFilters = [...prev];
                                const existingFilter = newFilters[existingFilterIndex];
                                
                                // Only add if it doesn't exist
                                if (!existingFilter.value.includes(currentValue)) {
                                  // For rating and distance, we only allow one value
                                  if (selectedView === FilterType.RATING || selectedView === FilterType.DISTANCE) {
                                    newFilters[existingFilterIndex] = {
                                      ...existingFilter,
                                      value: [currentValue]
                                    };
                                  } else {
                                    newFilters[existingFilterIndex] = {
                                      ...existingFilter,
                                      value: [...existingFilter.value, currentValue]
                                    };
                                  }
                                }
                                return newFilters;
                              } else {
                                // Create new filter
                                return [
                                  ...prev,
                                  {
                                    id: nanoid(),
                                    type: selectedView,
                                    operator: FilterOperator.IS,
                                    value: [currentValue],
                                  },
                                ];
                              }
                            });
                            
                            setTimeout(() => {
                              setSelectedView(null);
                              setCommandInput("");
                            }, 200);
                            setOpen(false);
                          }}
                        >
                          {filter.icon}
                          <span className="text-primary font-medium">
                            {filter.name as string}
                          </span>
                          {filter.label && (
                            <span className="text-muted-foreground text-xs ml-auto">
                              {filter.label}
                            </span>
                          )}
                        </CommandItem>
                      )
                    )}
                  </CommandGroup>
                ) : (
                  filterViewOptions.map(
                    (group: FilterOption[], index: number) => (
                      <React.Fragment key={index}>
                        <CommandGroup>
                          {group.map((filter: FilterOption) => (
                            <CommandItem
                              className="group text-muted-foreground flex gap-2 items-center cursor-pointer"
                              key={filter.name as string}
                              value={filter.name as string}
                              onSelect={(currentValue) => {
                                setSelectedView(currentValue as FilterType);
                                setCommandInput("");
                                commandInputRef.current?.focus();
                              }}
                            >
                              {filter.icon}
                              <span className="text-primary font-medium">
                                {filter.name as string}
                              </span>
                            </CommandItem>
                          ))}
                        </CommandGroup>
                        {index < filterViewOptions.length - 1 && (
                          <CommandSeparator />
                        )}
                      </React.Fragment>
                    )
                  )
                )}
              </CommandList>
            </Command>
          </AnimateChangeInHeight>
        </PopoverContent>
      </Popover>
    </div>
  );
}
