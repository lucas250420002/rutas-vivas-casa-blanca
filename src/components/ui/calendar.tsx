import * as React from "react";
import { DayPicker } from "react-day-picker";
import { cn } from "@/lib/utils";

export type CalendarProps = React.ComponentProps<typeof DayPicker>;

export function Calendar({
  className,
  classNames,
  showOutsideDays = true,
  ...props
}: CalendarProps) {
  return (
    <DayPicker
      showOutsideDays={showOutsideDays}
      className={cn("rounded-2xl border border-border/60 bg-card p-3 shadow-sm", className)}
      classNames={{
        months: "flex flex-col",
        month: "space-y-4",
        month_caption: "relative flex items-center justify-center px-8 pt-1",
        caption_label: "text-sm font-semibold text-foreground",
        nav: "absolute right-1 top-1 flex items-center gap-1",
        button_previous:
          "inline-flex h-7 w-7 items-center justify-center rounded-md border border-input bg-background text-foreground opacity-70 shadow-sm hover:bg-accent hover:opacity-100",
        button_next:
          "inline-flex h-7 w-7 items-center justify-center rounded-md border border-input bg-background text-foreground opacity-70 shadow-sm hover:bg-accent hover:opacity-100",
        month_grid: "w-full border-collapse",
        weekdays: "flex justify-between",
        weekday: "w-9 rounded-md text-center text-[0.8rem] font-normal text-muted-foreground",
        weeks: "",
        week: "mt-2 flex w-full justify-between",
        day: "relative h-9 w-9 p-0 text-center text-sm",
        day_button:
          "inline-flex h-9 w-9 items-center justify-center rounded-full p-0 font-normal text-foreground hover:bg-secondary aria-selected:opacity-100",
        selected:
          "rounded-full bg-primary text-primary-foreground hover:bg-primary hover:text-primary-foreground focus:bg-primary focus:text-primary-foreground",
        today: "rounded-full bg-secondary font-bold text-secondary-foreground",
        outside:
          "text-muted-foreground opacity-50 aria-selected:bg-accent/50 aria-selected:text-muted-foreground aria-selected:opacity-30",
        disabled: "text-muted-foreground opacity-30",
        range_middle: "bg-accent text-accent-foreground",
        hidden: "invisible",
        ...classNames,
      }}
      {...props}
    />
  );
}
Calendar.displayName = "Calendar";
