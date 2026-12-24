import { redirect } from "next/navigation";

export default function LoginReturnPage() {
  // The existing API returns the browser to /login after ThunderID completes.
  redirect("/");
}
