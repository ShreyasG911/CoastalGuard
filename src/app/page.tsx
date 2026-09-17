'use client';

import { useAuth } from '@/lib/auth-context';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import { Shield, Map as MapIcon, Zap, BarChart3, Users, Clock, ArrowRight } from 'lucide-react';

const stats = [
  { label: 'Active Hazards Tracked', value: '128', icon: MapIcon },
  { label: 'Community Members', value: '1.2k+', icon: Users },
  { label: 'AI Corroborations', value: '850', icon: Zap },
  { label: 'Avg Response Time', value: '14m', icon: Clock },
];

const features = [
  {
    title: 'Real-time Reporting',
    description: 'Report hazards instantly with automatic geolocation and photo evidence. Simple guest access available for rapid response.',
    icon: Shield,
    color: 'text-blue-600',
    bg: 'bg-blue-50 dark:bg-blue-900/20',
  },
  {
    title: 'Social Corroboration',
    description: 'AI-powered analysis of social media trends to verify and severity-score reports automatically using sentiment intelligence.',
    icon: Zap,
    color: 'text-amber-600',
    bg: 'bg-amber-50 dark:bg-amber-900/20',
  },
  {
    title: 'Interactive Hazard Map',
    description: 'Open-access interactive map for citizens to stay informed about local coastal threats and ongoing recovery efforts.',
    icon: MapIcon,
    color: 'text-emerald-600',
    bg: 'bg-emerald-50 dark:bg-emerald-900/20',
  },
];

export default function Home() {
  const { user, isLoading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!isLoading && user) {
      // Keep them on landing if they want to explore, or redirect if it's their first time
      // For now, let's allow them to see the landing page
    }
  }, [user, isLoading]);

  if (isLoading) return (
    <div className="flex min-h-screen items-center justify-center bg-white dark:bg-zinc-950">
      <div className="h-12 w-12 animate-spin rounded-full border-4 border-blue-600 border-t-transparent"></div>
    </div>
  );

  return (
    <div className="flex min-h-screen flex-col bg-white dark:bg-zinc-950">
      {/* Hero Section */}
      <section className="relative overflow-hidden px-4 pt-20 pb-32 sm:pt-32 lg:px-8">
        <div className="absolute inset-0 -z-10 bg-[radial-gradient(45%_45%_at_50%_50%,rgba(37,99,235,0.1)_0,rgba(255,255,255,0)_100%)] dark:bg-[radial-gradient(45%_45%_at_50%_50%,rgba(37,99,235,0.15)_0,rgba(9,9,11,0)_100%)]" />
        
        <div className="mx-auto max-w-7xl text-center">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
          >
            <span className="inline-block rounded-full bg-blue-100 px-3 py-1 text-xs font-semibold uppercase tracking-wider text-blue-700 dark:bg-blue-900/30 dark:text-blue-400">
              Community-Driven Safety
            </span>
            <h1 className="mt-6 text-5xl font-extrabold tracking-tight text-zinc-900 dark:text-zinc-50 sm:text-7xl">
              Coastal<span className="text-blue-600">Guard</span>
            </h1>
            <p className="mx-auto mt-6 max-w-2xl text-xl leading-8 text-zinc-600 dark:text-zinc-400">
              The next generation coastal hazard reporting platform. Corroborating citizen reports with real-time AI social intelligence to protect our shorelines.
            </p>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.2 }}
            className="mt-10 flex flex-col items-center justify-center gap-4 sm:flex-row"
          >
            {user ? (
              <Link
                href={
                  user.role.toLowerCase() === 'admin'
                    ? '/admin'
                    : user.role.toLowerCase() === 'analyst'
                    ? '/analyst'
                    : '/report'
                }
                className="group flex items-center gap-2 rounded-full bg-blue-600 px-8 py-4 text-lg font-semibold text-white shadow-xl hover:bg-blue-500 transition-all hover:scale-105"
              >
                {user.role.toLowerCase() === 'analyst' ? 'INCOIS Analytics' : 'Go to Dashboard'}
                <ArrowRight className="h-5 w-5 group-hover:translate-x-1 transition-transform" />
              </Link>
            ) : (
              <>
                <Link
                  href="/login"
                  className="group flex items-center gap-2 rounded-full bg-blue-600 px-8 py-4 text-lg font-semibold text-white shadow-xl hover:bg-blue-500 transition-all hover:scale-105"
                >
                  Start Reporting
                  <ArrowRight className="h-5 w-5 group-hover:translate-x-1 transition-transform" />
                </Link>
                <Link
                  href="/register"
                  className="rounded-full border border-zinc-200 bg-white px-8 py-4 text-lg font-semibold text-zinc-900 shadow-sm hover:bg-zinc-50 transition-all dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-50 dark:hover:bg-zinc-800"
                >
                  Join Community
                </Link>
              </>
            )}
            <Link
              href="/map"
              className="flex items-center gap-2 rounded-full border border-blue-600 px-8 py-4 text-lg font-semibold text-blue-600 hover:bg-blue-50 transition-all dark:hover:bg-blue-900/20"
            >
              <MapIcon className="h-5 w-5" />
              Live Hazard Map
            </Link>
          </motion.div>
        </div>
      </section>

      {/* Stats Section */}
      <section className="bg-zinc-50 py-20 dark:bg-zinc-900/50">
        <div className="mx-auto max-w-7xl px-4 lg:px-8">
          <div className="grid grid-cols-2 gap-8 md:grid-cols-4">
            {stats.map((stat, idx) => (
              <motion.div
                key={stat.label}
                initial={{ opacity: 0, scale: 0.9 }}
                whileInView={{ opacity: 1, scale: 1 }}
                viewport={{ once: true }}
                transition={{ delay: idx * 0.1 }}
                className="text-center"
              >
                <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-white text-blue-600 shadow-sm dark:bg-zinc-800">
                  <stat.icon className="h-6 w-6" />
                </div>
                <div className="text-3xl font-bold text-zinc-900 dark:text-zinc-50">{stat.value}</div>
                <div className="text-sm text-zinc-600 dark:text-zinc-400">{stat.label}</div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-24 px-4 lg:px-8">
        <div className="mx-auto max-w-7xl">
          <div className="text-center mb-16">
            <h2 className="text-3xl font-bold text-zinc-900 dark:text-zinc-50 sm:text-4xl">Built for Resilience</h2>
            <p className="mt-4 text-lg text-zinc-600 dark:text-zinc-400">Our platform leverages advanced technology to ensure rapid response and accurate information.</p>
          </div>
          <div className="grid grid-cols-1 gap-12 sm:grid-cols-3">
            {features.map((feature, idx) => (
              <motion.div
                key={feature.title}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: idx * 0.2 }}
                className="group relative rounded-3xl border border-zinc-100 p-8 shadow-sm transition-all hover:shadow-md dark:border-zinc-800 dark:bg-zinc-900/50"
              >
                <div className={`mb-6 flex h-14 w-14 items-center justify-center rounded-2xl ${feature.bg} ${feature.color}`}>
                  <feature.icon className="h-7 w-7" />
                </div>
                <h3 className="mb-3 text-xl font-bold text-zinc-900 dark:text-zinc-50">{feature.title}</h3>
                <p className="text-zinc-600 dark:text-zinc-400 leading-relaxed">{feature.description}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-24 px-4 lg:px-8">
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          whileInView={{ opacity: 1, scale: 1 }}
          viewport={{ once: true }}
          className="mx-auto max-w-5xl rounded-[3rem] bg-blue-600 px-8 py-16 text-center text-white shadow-2xl"
        >
          <h2 className="text-4xl font-bold">Help Protect Our Coastlines</h2>
          <p className="mx-auto mt-6 max-w-xl text-lg text-blue-100">
            Join thousands of volunteers in monitoring and reporting coastal hazards. Your contributions save lives and protect ecosystems.
          </p>
          <div className="mt-10 flex justify-center">
            <Link
              href="/register"
              className="rounded-full bg-white px-10 py-4 text-lg font-bold text-blue-600 shadow-xl hover:bg-zinc-50 transition-all hover:scale-105"
            >
              Get Started for Free
            </Link>
          </div>
        </motion.div>
      </section>

      {/* Footer */}
      <footer className="mt-auto border-t border-zinc-100 py-12 dark:border-zinc-800">
        <div className="mx-auto max-w-7xl px-4 text-center text-zinc-500 dark:text-zinc-400 lg:px-8">
          <div className="mb-4 text-lg font-bold text-blue-600">CoastalGuard</div>
          <p className="text-sm">© 2026 CoastalGuard Disaster Management. All rights reserved.</p>
        </div>
      </footer>
    </div>
  );
}
