import { Alert } from "@resana/ui/alert";
import type { Search } from "@/lib/page";

/** Somebody was sent back here because signing in did not work: say so instead of showing the home page as if nothing happened. */
export async function SignInNotice({ searchParams, fa }: { searchParams: Promise<Search>; fa: boolean }) {
  if (!(await searchParams).auth) return null;
  return (
    <Alert tone="danger" className="mt-5" title={fa ? "ورود انجام نشد" : "Signing in did not work"}>
      {fa ? "چند لحظهٔ دیگر دوباره امتحان کنید." : "Wait a moment and try once more."}
    </Alert>
  );
}
