import { serve } from "inngest/next";
import { inngest } from "@/lib/inngest";
import {
  dailyDealBlast,
  nightBeforeLockdown,
  hourlyReminder,
} from "@/inngest/functions";

export const { GET, POST, PUT } = serve({
  client: inngest,
  functions: [dailyDealBlast, nightBeforeLockdown, hourlyReminder],
});
