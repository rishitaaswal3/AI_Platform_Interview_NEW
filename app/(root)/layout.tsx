import Link from "next/link";
import Image from "next/image";
import { ReactNode } from "react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/footer";


const Layout = async ({ children }: { children: ReactNode }) => {
  return (
    <div className="w-full">
     <Navbar/>
     <main className="min-h-screen w-full">
      {children}
      </main>
     <Footer />
    </div>
  );
};

export default Layout;