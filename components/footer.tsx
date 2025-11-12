"use client";

import Link from "next/link";

const Footer = () => {
  const year = new Date().getFullYear();

  return (
    <footer className="w-full bg-[#0a0e2e] text-white mt-auto">

      {/* Contact Info Bar */}
      <div className="bg-[#1a1f4d] py-8">
        <div className="container mx-auto px-6 md:px-12 lg:px-20">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-6 sm:gap-8">
            {/* Call Us */}
            <div className="flex items-center gap-4">
              <div className="flex-shrink-0">
                <div className="w-12 h-12 bg-[#1a1f4d] rounded-full flex items-center justify-center">
                  <svg className="w-6 h-6 text-white" fill="currentColor" viewBox="0 0 20 20">
                    <path d="M2 3a1 1 0 011-1h2.153a1 1 0 01.986.836l.74 4.435a1 1 0 01-.54 1.06l-1.548.773a11.037 11.037 0 006.105 6.105l.774-1.548a1 1 0 011.059-.54l4.435.74a1 1 0 01.836.986V17a1 1 0 01-1 1h-2C7.82 18 2 12.18 2 5V3z" />
                  </svg>
                </div>
              </div>
              <div>
                <h3 className="text-white font-bold text-lg mb-1">Call Us</h3>
                <p className="text-white text-sm">(+91) 91699 13344</p>
                <p className="text-white text-sm">(+91) 97874 67575</p>
              </div>
            </div>

            {/* Mail Us */}
            <div className="flex items-center gap-4">
              <div className="flex-shrink-0">
                <div className="w-12 h-12 bg-[#1a1f4d] rounded-full flex items-center justify-center">
                  <svg className="w-6 h-6 text-white" fill="currentColor" viewBox="0 0 20 20">
                    <path d="M2.003 5.884L10 9.882l7.997-3.998A2 2 0 0016 4H4a2 2 0 00-1.997 1.884z" />
                    <path d="M18 8.118l-8 4-8-4V14a2 2 0 002 2h12a2 2 0 002-2V8.118z" />
                  </svg>
                </div>
              </div>
              <div>
                <h3 className="text-white font-bold text-lg mb-1">Mail Us</h3>
                <p className="text-white text-sm">support@nexthire.ai</p>
              </div>
            </div>

            {/* Follow Us */}
            <div className="flex items-center gap-4">
              <div className="flex-shrink-0">
                <div className="w-12 h-12 bg-[#1a1f4d] rounded-full flex items-center justify-center">
                  <svg className="w-6 h-6 text-white" fill="currentColor" viewBox="0 0 20 20">
                    <path d="M15 8a3 3 0 10-2.977-2.63l-4.94 2.47a3 3 0 100 4.319l4.94 2.47a3 3 0 10.895-1.789l-4.94-2.47a3.027 3.027 0 000-.74l4.94-2.47C13.456 7.68 14.19 8 15 8z" />
                  </svg>
                </div>
              </div>
              <div>
                <h3 className="text-white font-bold text-lg mb-1">Follow Us</h3>
                <div className="flex gap-2">
                  <Link href="https://facebook.com" target="_blank" className="w-8 h-8 bg-[#3b5998] rounded-full flex items-center justify-center hover:scale-110 transition-transform ">
                    <svg className="w-4 h-4 text-white" fill="currentColor" viewBox="0 0 24 24">
                      <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"/>
                    </svg>
                  </Link>
                  <Link href="https://twitter.com" target="_blank" className="w-8 h-8 bg-[#1DA1F2] rounded-full flex items-center justify-center hover:scale-110 transition-transform">
                    <svg className="w-4 h-4 text-white" viewBox="0 0 24 24" fill="currentColor">
                      <path d="M22.162 5.656c-.793.352-1.644.59-2.538.698a4.43 4.43 0 0 0 1.944-2.445 8.86 8.86 0 0 1-2.807 1.073a4.415 4.415 0 0 0-7.516 4.024 12.53 12.53 0 0 1-9.095-4.612 4.414 4.414 0 0 0 1.366 5.892 4.4 4.4 0 0 1-2-.553v.056a4.415 4.415 0 0 0 3.54 4.327 4.43 4.43 0 0 1-1.996.076 4.417 4.417 0 0 0 4.123 3.066A8.85 8.85 0 0 1 2 19.54a12.47 12.47 0 0 0 6.756 1.98c8.108 0 12.544-6.717 12.544-12.544 0-.191-.004-.381-.013-.57a8.96 8.96 0 0 0 2.19-2.29l-.005-.004z"/>
                    </svg>
                  </Link>
                  <Link href="https://instagram.com" target="_blank" className="w-8 h-8 bg-gradient-to-tr from-[#f9ce34] via-[#ee2a7b] to-[#6228d7] rounded-full flex items-center justify-center hover:scale-110 transition-transform">
                    <svg className="w-4 h-4 text-white" fill="currentColor" viewBox="0 0 24 24">
                      <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z"/>
                    </svg>
                  </Link>
                  <Link href="https://linkedin.com" target="_blank" className="w-8 h-8 bg-[#0077b5] rounded-full flex items-center justify-center hover:scale-110 transition-transform">
                    <svg className="w-4 h-4 text-white" fill="currentColor" viewBox="0 0 24 24">
                      <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.138.92-2.063 2.063-2.063 1.14 0 2.064.925 2.064 2.063 0 1.139-.925 2.065-2.064 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z"/>
                    </svg>
                  </Link>
                  <Link href="https://youtube.com" target="_blank" className="w-8 h-8 bg-[#FF0000] rounded-full flex items-center justify-center hover:scale-110 transition-transform">
                    <svg className="w-4 h-4 text-white" fill="currentColor" viewBox="0 0 24 24">
                      <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z"/>
                    </svg>
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Main Footer Content */}
      <div className="bg-[#1a1f4d] py-13">
        <div className="container mx-auto px-6 md:px-12 lg:px-20">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-12">
            
            {/* About Us */}
            <div>
              <h3 className="text-white font-bold text-xl mb-6">About Us</h3>
              <p className="text-gray-400 text-sm leading-relaxed">
                Earnest team committed to delivering the best in industry. We're more than happy to discuss your project & just reach out to partner with us.
              </p>
            </div>

            {/* Product & Services */}
            <div>
              <h3 className="text-white font-bold text-xl mb-6">Product & Services</h3>
              <ul className="space-y-3">
                <li>
                  <Link href="/services/web-development" className="text-gray-400 hover:text-[#00ff9d] transition-colors text-sm">
                    Web Development
                  </Link>
                </li>
                <li>
                  <Link href="/services/web-design" className="text-gray-400 hover:text-[#00ff9d] transition-colors text-sm">
                    Web Design
                  </Link>
                </li>
                <li>
                  <Link href="/services/app-development" className="text-gray-400 hover:text-[#00ff9d] transition-colors text-sm">
                    Android App Development
                  </Link>
                </li>
                <li>
                  <Link href="/services/digital-marketing" className="text-gray-400 hover:text-[#00ff9d] transition-colors text-sm">
                    Digital Marketing
                  </Link>
                </li>
                <li>
                  <Link href="/services/school-management" className="text-gray-400 hover:text-[#00ff9d] transition-colors text-sm">
                    School Management Software
                  </Link>
                </li>
              </ul>
            </div>

            {/* Quick Links */}
            <div>
              <h3 className="text-white font-bold text-xl mb-6">Quick Links</h3>
              <ul className="space-y-3">
                <li>
                  <Link href="/portfolio" className="text-gray-400 hover:text-[#00ff9d] transition-colors text-sm">
                    Portfolio
                  </Link>
                </li>
                <li>
                  <Link href="/blog" className="text-gray-400 hover:text-[#00ff9d] transition-colors text-sm">
                    Blog
                  </Link>
                </li>
                <li>
                  <Link href="/careers" className="text-gray-400 hover:text-[#00ff9d] transition-colors text-sm">
                    Careers
                  </Link>
                </li>
                <li>
                  <Link href="/about" className="text-gray-400 hover:text-[#00ff9d] transition-colors text-sm">
                    About Us
                  </Link>
                </li>
                <li>
                  <Link href="/contact" className="text-gray-400 hover:text-[#00ff9d] transition-colors text-sm">
                    Contact Us
                  </Link>
                </li>
              </ul>
            </div>

            {/* Contacts */}
            <div>
              <h3 className="text-white font-bold text-xl mb-6">Contacts</h3>
              <ul className="space-y-4 text-sm">
                <li>
                  <p className="text-white font-semibold mb-1">Address:</p>
                  <p className="text-gray-400">#24, MK SQURE 2nd Floor,</p>
                  <p className="text-gray-400">Shivaji Maraharaj Garden,</p>
                  <p className="text-gray-400">Shivajinagar, Coimbatore-05,</p>
                  <p className="text-gray-400">Tamilnadu India</p>
                </li>
                <li>
                  <p className="text-white font-semibold mb-1">Email:</p>
                  <Link href="mailto:support@nexthire.ai" className="text-gray-400 hover:text-[#00ff9d] transition-colors">
                    support@nexthire.ai
                  </Link>
                </li>
                {/* <li>
                  <p className="text-white font-semibold mb-1">Phone:</p>
                  <Link href="tel:+919169913344" className="text-gray-400 hover:text-[#00ff9d] transition-colors block">
                    +91 91699 13344
                  </Link>
                  <Link href="tel:+919787467575" className="text-gray-400 hover:text-[#00ff9d] transition-colors block">
                    +91 97874 67575
                  </Link>
                </li> */}
              </ul>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Bar */}
      <div className="bg-[#0a0e2e] border-t border-gray-700">
        <div className="container mx-auto px-6 md:px-12 lg:px-20 py-6">
          <div className="flex flex-col md:flex-row items-center justify-between gap-4 text-sm text-gray-400">
            <p>Copyright © {year} NextHire. All Rights Reserved</p>
            <div className="flex items-center gap-4">
              <Link href="/terms" className="hover:text-[#00ff9d] transition-colors">
                Terms and Conditions
              </Link>
              <span className="text-gray-600">|</span>
              <Link href="/privacy" className="hover:text-[#00ff9d] transition-colors">
                Privacy Policy
              </Link>
              <span className="text-gray-600">|</span>
              <Link href="/cancellation" className="hover:text-[#00ff9d] transition-colors">
                Cancellation Policy
              </Link>
              <span className="text-gray-600">|</span>
              <Link href="/refund" className="hover:text-[#00ff9d] transition-colors">
                Refund Policy
              </Link>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;