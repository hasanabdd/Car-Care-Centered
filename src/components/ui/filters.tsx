import { Checkbox } from "./checkbox";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
} from "./command";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "./dropdown-menu";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "./popover";
import { cn } from "../../lib/utils";
import {
  Check,
  X,
  Tag,
  Star,
  MapPin,
  Car,
  Clock,
  DollarSign,
  Calendar,
  Sparkles,
  Shield,
  Droplets
} from "lucide-react";
import * as React from "react";
import { Dispatch, SetStateAction, useRef, useState, useEffect } from "react";
import { Button } from "./button";
import { AnimatePresence, motion } from "framer-motion";

interface AnimateChangeInHeightProps {
  children: React.ReactNode;
  className?: string;
}

export const AnimateChangeInHeight: React.FC<AnimateChangeInHeightProps> = ({
  children,
  className,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [height, setHeight] = useState<number | "auto">("auto");

  useEffect(() => {
    if (containerRef.current) {
      const resizeObserver = new ResizeObserver((entries) => {
        const observedHeight = entries[0].contentRect.height;
        setHeight(observedHeight);
      });

      resizeObserver.observe(containerRef.current);

      return () => {
        resizeObserver.disconnect();
      };
    }
  }, []);

  return (
    <motion.div
      className={cn(className, "overflow-hidden")}
      style={{ height }}
      animate={{ height }}
      transition={{ duration: 0.1, damping: 0.2, ease: "easeIn" }}
    >
      <div ref={containerRef}>{children}</div>
    </motion.div>
  );
};

export enum FilterType {
  PRICE = "Price",
  RATING = "Rating",
  DISTANCE = "Distance",
  SERVICE_TYPE = "Service Type",
  AVAILABILITY = "Availability",
}

export enum FilterOperator {
  IS = "is",
  IS_NOT = "is not",
  IS_ANY_OF = "is any of",
  INCLUDE = "include",
  DO_NOT_INCLUDE = "do not include",
  LESS_THAN = "less than",
  GREATER_THAN = "greater than",
}

export enum Price {
  UNDER_10 = "Under JD 10",
  JD_10_TO_30 = "JD 10 - JD 30",
  JD_30_TO_50 = "JD 30 - JD 50",
  OVER_50 = "Over JD 50",
}

export enum Rating {
  FIVE_STARS = "5 Stars",
  FOUR_PLUS = "4+ Stars",
  THREE_PLUS = "3+ Stars",
}

export enum Distance {
  UNDER_5_KM = "Under 5 km",
  UNDER_10_KM = "Under 10 km",
  UNDER_20_KM = "Under 20 km",
}

export enum ServiceType {
  WASH = "Wash",
  DETAILING = "Detailing",
  POLISHING = "Polishing",
  CERAMIC = "Ceramic",
}

export enum Availability {
  OPEN_NOW = "Open Now",
  TODAY = "Today",
  TOMORROW = "Tomorrow",
  THIS_WEEK = "This Week",
}

export type FilterOption = {
  name: FilterType | Price | Rating | Distance | ServiceType | Availability;
  icon: React.ReactNode | undefined;
  label?: string;
};

export type Filter = {
  id: string;
  type: FilterType;
  operator: FilterOperator;
  value: string[];
};

const FilterIcon = ({
  type,
}: {
  type: FilterType | Price | Rating | Distance | ServiceType | Availability;
}) => {
  switch (type) {
    case FilterType.PRICE:
      return <DollarSign className="size-3.5" />;
    case FilterType.RATING:
      return <Star className="size-3.5" />;
    case FilterType.DISTANCE:
      return <MapPin className="size-3.5" />;
    case FilterType.SERVICE_TYPE:
      return <Car className="size-3.5" />;
    case FilterType.AVAILABILITY:
      return <Clock className="size-3.5" />;
    case Price.UNDER_10:
    case Price.JD_10_TO_30:
    case Price.JD_30_TO_50:
    case Price.OVER_50:
      return <DollarSign className="size-3.5 text-green-500" />;
    case Rating.FIVE_STARS:
    case Rating.FOUR_PLUS:
    case Rating.THREE_PLUS:
      return <Star className="size-3.5 text-yellow-500 fill-yellow-500" />;
    case Distance.UNDER_5_KM:
    case Distance.UNDER_10_KM:
    case Distance.UNDER_20_KM:
      return <MapPin className="size-3.5 text-blue-500" />;
    case ServiceType.WASH:
      return <Droplets className="size-3.5 text-blue-400" />;
    case ServiceType.DETAILING:
      return <Sparkles className="size-3.5 text-purple-400" />;
    case ServiceType.POLISHING:
      return <Car className="size-3.5 text-zinc-400" />;
    case ServiceType.CERAMIC:
      return <Shield className="size-3.5 text-accent" />;
    case Availability.OPEN_NOW:
    case Availability.TODAY:
    case Availability.TOMORROW:
    case Availability.THIS_WEEK:
      return <Calendar className="size-3.5 text-orange-400" />;
    default:
      return <Tag className="size-3.5" />;
  }
};

export const filterViewOptions: FilterOption[][] = [
  [
    {
      name: FilterType.SERVICE_TYPE,
      icon: <FilterIcon type={FilterType.SERVICE_TYPE} />,
    },
    {
      name: FilterType.PRICE,
      icon: <FilterIcon type={FilterType.PRICE} />,
    },
    {
      name: FilterType.RATING,
      icon: <FilterIcon type={FilterType.RATING} />,
    },
  ],
  [
    {
      name: FilterType.DISTANCE,
      icon: <FilterIcon type={FilterType.DISTANCE} />,
    },
    {
      name: FilterType.AVAILABILITY,
      icon: <FilterIcon type={FilterType.AVAILABILITY} />,
    },
  ],
];

export const priceFilterOptions: FilterOption[] = Object.values(Price).map(
  (price) => ({
    name: price,
    icon: <FilterIcon type={price} />,
  })
);

export const ratingFilterOptions: FilterOption[] = Object.values(
  Rating
).map((rating) => ({
  name: rating,
  icon: <FilterIcon type={rating} />,
}));

export const distanceFilterOptions: FilterOption[] = Object.values(Distance).map(
  (distance) => ({
    name: distance,
    icon: <FilterIcon type={distance} />,
  })
);

export const serviceTypeFilterOptions: FilterOption[] = Object.values(
  ServiceType
).map((serviceType) => ({
  name: serviceType,
  icon: <FilterIcon type={serviceType} />,
}));

export const availabilityFilterOptions: FilterOption[] = Object.values(Availability).map(
  (availability) => ({
    name: availability,
    icon: <FilterIcon type={availability} />,
  })
);

export const filterViewToFilterOptions: Record<FilterType, FilterOption[]> = {
  [FilterType.PRICE]: priceFilterOptions,
  [FilterType.RATING]: ratingFilterOptions,
  [FilterType.DISTANCE]: distanceFilterOptions,
  [FilterType.SERVICE_TYPE]: serviceTypeFilterOptions,
  [FilterType.AVAILABILITY]: availabilityFilterOptions,
};

const filterOperators = ({
  filterType,
  filterValues,
}: {
  filterType: FilterType;
  filterValues: string[];
}) => {
  switch (filterType) {
    case FilterType.SERVICE_TYPE:
    case FilterType.PRICE:
    case FilterType.AVAILABILITY:
      if (Array.isArray(filterValues) && filterValues.length > 1) {
        return [FilterOperator.IS_ANY_OF, FilterOperator.IS_NOT];
      } else {
        return [FilterOperator.IS, FilterOperator.IS_NOT];
      }
    case FilterType.RATING:
    case FilterType.DISTANCE:
      return [FilterOperator.IS, FilterOperator.LESS_THAN, FilterOperator.GREATER_THAN];
    default:
      return [];
  }
};

const FilterOperatorDropdown = ({
  filterType,
  operator,
  filterValues,
  setOperator,
}: {
  filterType: FilterType;
  operator: FilterOperator;
  filterValues: string[];
  setOperator: (operator: FilterOperator) => void;
}) => {
  const operators = filterOperators({ filterType, filterValues });
  return (
    <DropdownMenu>
      <DropdownMenuTrigger className="bg-primary/10 hover:bg-primary/20 px-1.5 py-1 text-primary/70 hover:text-primary transition shrink-0">
        {operator}
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="w-fit min-w-fit">
        {operators.map((operator) => (
          <DropdownMenuItem
            key={operator}
            onClick={() => setOperator(operator)}
          >
            {operator}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
};

const FilterValueCombobox = ({
  filterType,
  filterValues,
  setFilterValues,
}: {
  filterType: FilterType;
  filterValues: string[];
  setFilterValues: (filterValues: string[]) => void;
}) => {
  const [open, setOpen] = useState(false);
  const [commandInput, setCommandInput] = useState("");
  const commandInputRef = useRef<HTMLInputElement>(null);
  const nonSelectedFilterValues = filterViewToFilterOptions[filterType]?.filter(
    (filter) => !filterValues.includes(filter.name as string)
  );
  return (
    <Popover
      open={open}
      onOpenChange={(open) => {
        setOpen(open);
        if (!open) {
          setTimeout(() => {
            setCommandInput("");
          }, 200);
        }
      }}
    >
      <PopoverTrigger
        className="rounded-none px-1.5 py-1 bg-primary/10 hover:bg-primary/20 transition
  text-primary/70 hover:text-primary shrink-0"
      >
        <div className="flex gap-1.5 items-center">
          {filterType !== FilterType.RATING && filterType !== FilterType.DISTANCE && (
            <div
              className={cn(
                "flex items-center flex-row",
                "-space-x-1.5"
              )}
            >
              <AnimatePresence mode="popLayout">
                {filterValues?.slice(0, 3).map((value) => (
                  <motion.div
                    key={value}
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -10 }}
                    transition={{ duration: 0.2 }}
                  >
                    <FilterIcon type={value as any} />
                  </motion.div>
                ))}
              </AnimatePresence>
            </div>
          )}
          {filterValues?.length === 1
            ? filterValues?.[0]
            : `${filterValues?.length} selected`}
        </div>
      </PopoverTrigger>
      <PopoverContent className="w-[200px] p-0">
        <AnimateChangeInHeight>
          <Command>
            <CommandInput
              placeholder={filterType}
              className="h-9"
              value={commandInput}
              onInputCapture={(e) => {
                setCommandInput(e.currentTarget.value);
              }}
              ref={commandInputRef}
            />
            <CommandList>
              <CommandEmpty>No results found.</CommandEmpty>
              <CommandGroup>
                {filterValues.map((value) => (
                  <CommandItem
                    key={value}
                    className="group flex gap-2 items-center"
                    onSelect={() => {
                      setFilterValues(filterValues.filter((v) => v !== value));
                      setTimeout(() => {
                        setCommandInput("");
                      }, 200);
                      setOpen(false);
                    }}
                  >
                    <Checkbox checked={true} />
                    <FilterIcon type={value as any} />
                    {value}
                  </CommandItem>
                ))}
              </CommandGroup>
              {nonSelectedFilterValues?.length > 0 && (
                <>
                  <CommandSeparator />
                  <CommandGroup>
                    {nonSelectedFilterValues.map((filter: FilterOption) => (
                      <CommandItem
                        className="group flex gap-2 items-center"
                        key={filter.name}
                        value={filter.name}
                        onSelect={(currentValue: string) => {
                          setFilterValues([...filterValues, filter.name as string]);
                          setTimeout(() => {
                            setCommandInput("");
                          }, 200);
                          setOpen(false);
                        }}
                      >
                        <Checkbox
                          checked={false}
                          className="opacity-0 group-data-[selected=true]:opacity-100"
                        />
                        {filter.icon}
                        <span className="text-primary font-medium">
                          {filter.name}
                        </span>
                        {filter.label && (
                          <span className="text-muted-foreground text-xs ml-auto">
                            {filter.label}
                          </span>
                        )}
                      </CommandItem>
                    ))}
                  </CommandGroup>
                </>
              )}
            </CommandList>
          </Command>
        </AnimateChangeInHeight>
      </PopoverContent>
    </Popover>
  );
};

const FilterValueSingleCombobox = ({
  filterType,
  filterValues,
  setFilterValues,
}: {
  filterType: FilterType;
  filterValues: string[];
  setFilterValues: (filterValues: string[]) => void;
}) => {
  const [open, setOpen] = useState(false);
  const [commandInput, setCommandInput] = useState("");
  const commandInputRef = useRef<HTMLInputElement>(null);
  return (
    <Popover
      open={open}
      onOpenChange={(open) => {
        setOpen(open);
        if (!open) {
          setTimeout(() => {
            setCommandInput("");
          }, 200);
        }
      }}
    >
      <PopoverTrigger
        className="rounded-none px-1.5 py-1 bg-primary/10 hover:bg-primary/20 transition
  text-primary/70 hover:text-primary shrink-0"
      >
        {filterValues?.[0]}
      </PopoverTrigger>
      <PopoverContent className="w-fit p-0">
        <AnimateChangeInHeight>
          <Command>
            <CommandInput
              placeholder={filterType}
              className="h-9"
              value={commandInput}
              onInputCapture={(e) => {
                setCommandInput(e.currentTarget.value);
              }}
              ref={commandInputRef}
            />
            <CommandList>
              <CommandEmpty>No results found.</CommandEmpty>
              <CommandGroup>
                {filterViewToFilterOptions[filterType].map(
                  (filter: FilterOption) => (
                    <CommandItem
                      className="group flex gap-2 items-center"
                      key={filter.name}
                      value={filter.name}
                      onSelect={(currentValue: string) => {
                        setFilterValues([filter.name as string]);
                        setTimeout(() => {
                          setCommandInput("");
                        }, 200);
                        setOpen(false);
                      }}
                    >
                      <span className="text-primary font-medium">
                        {filter.name}
                      </span>
                      <Check
                        className={cn(
                          "ml-auto",
                          filterValues.includes(filter.name as string)
                            ? "opacity-100"
                            : "opacity-0"
                        )}
                      />
                    </CommandItem>
                  )
                )}
              </CommandGroup>
            </CommandList>
          </Command>
        </AnimateChangeInHeight>
      </PopoverContent>
    </Popover>
  );
};

export default function Filters({
  filters,
  setFilters,
}: {
  filters: Filter[];
  setFilters: Dispatch<SetStateAction<Filter[]>>;
}) {
  return (
    <div className="flex gap-2 flex-wrap">
      {filters
        .filter((filter) => filter.value?.length > 0)
        .map((filter) => (
          <div key={filter.id} className="flex gap-[1px] items-center text-xs">
            <div className="flex gap-1.5 shrink-0 rounded-l bg-primary/10 px-1.5 py-1 items-center">
              <FilterIcon type={filter.type} />
              {filter.type}
            </div>
            <FilterOperatorDropdown
              filterType={filter.type}
              operator={filter.operator}
              filterValues={filter.value}
              setOperator={(operator) => {
                setFilters((prev) =>
                  prev.map((f) => (f.id === filter.id ? { ...f, operator } : f))
                );
              }}
            />
            {filter.type === FilterType.RATING ||
            filter.type === FilterType.DISTANCE ? (
              <FilterValueSingleCombobox
                filterType={filter.type}
                filterValues={filter.value}
                setFilterValues={(filterValues) => {
                  setFilters((prev) =>
                    prev.map((f) =>
                      f.id === filter.id ? { ...f, value: filterValues } : f
                    )
                  );
                }}
              />
            ) : (
              <FilterValueCombobox
                filterType={filter.type}
                filterValues={filter.value}
                setFilterValues={(filterValues) => {
                  setFilters((prev) =>
                    prev.map((f) =>
                      f.id === filter.id ? { ...f, value: filterValues } : f
                    )
                  );
                }}
              />
            )}
            <Button
              variant="ghost"
              size="icon"
              onClick={() => {
                setFilters((prev) => prev.filter((f) => f.id !== filter.id));
              }}
              className="bg-primary/10 rounded-l-none rounded-r-sm h-6 w-6 text-primary/70 hover:text-primary hover:bg-primary/20 transition shrink-0"
            >
              <X className="size-3" />
            </Button>
          </div>
        ))}
    </div>
  );
}
