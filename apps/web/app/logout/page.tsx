import { redirect } from "next/navigation";

export default function LogoutReturnPage() {
  // The existing API returns the browser to /logout after signing out.
  redirect("/");
}
