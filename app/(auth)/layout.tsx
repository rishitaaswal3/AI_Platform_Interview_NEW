import { ReactNode } from "react";
import { redirect } from "next/navigation";

import { isAuthenticated } from "@/lib/actions/auth.action";


const AuthLayout = async ({ children }: { children: ReactNode }) => {
  const isUserAuthenticated = await isAuthenticated();
  if (isUserAuthenticated) redirect("/");

  return (
    <div className="flex flex-col min-h-screen w-full">
      <main className="flex-grow w-full flex items-center justify-center">
        {children}
      </main>
      
    </div>
  );
};

export default AuthLayout;
