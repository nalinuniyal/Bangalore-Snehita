"use client";
import dynamic from "next/dynamic";
import { Skeleton } from "./ui/primitives";

export const LazyMap = dynamic(() => import("./map-view").then((m) => m.MapView), {
  ssr: false,
  loading: () => <Skeleton className="h-[420px] w-full" />,
});
