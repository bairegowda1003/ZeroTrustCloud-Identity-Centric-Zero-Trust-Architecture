import { useCallback, useEffect, useRef, useState } from 'react';
import { requestKubernetesStatus, type LiveKubernetesStatusResponse } from '../utils/kubernetesStatus';
import { shareObservation } from '../utils/shareObservation';
import * as identity from '../utils/identityWorkloads';
import * as policy from '../utils/gatekeeperPolicies';
import * as network from '../utils/securityNetwork';
import * as verification from '../utils/securityVerification';

export const mountRequests = {
  cluster: shareObservation(requestKubernetesStatus),
  identity: shareObservation(identity.requestIdentityWorkloads),
  policy: shareObservation(policy.requestGatekeeperPolicies),
  network: shareObservation(network.requestSecurityNetwork),
};

export interface Observation<T> {
  data: T | null;
  retrievedAt: string | null;
  error: string | null;
  isLoading: boolean;
  staleReason: string | null;
  refresh: () => void;
}

export function useSource<T extends { collectedAt: string }>(
  request: (signal: AbortSignal) => Promise<T>,
  ageReason: (time: string, now: number) => string | null,
  mountRequest = request,
): Observation<T> {
  const [data, setData] = useState<T | null>(null);
  const [retrievedAt, setRetrievedAt] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setLoading] = useState(true);
  const [age, setAge] = useState<string | null>(null);
  const active = useRef<AbortController>();
  const collect = useCallback(async (load: typeof request) => {
    active.current?.abort();
    const controller = new AbortController();
    active.current = controller;
    setLoading(true);
    setError(null);
    try {
      const next = await load(controller.signal);
      if (controller.signal.aborted) return;
      setData(next);
      setRetrievedAt(new Date().toISOString());
      setAge(ageReason(next.collectedAt, Date.now()));
    } catch (cause) {
      if (!controller.signal.aborted) setError(cause instanceof Error ? cause.message : 'Source unavailable');
    } finally {
      if (!controller.signal.aborted) setLoading(false);
    }
  }, [ageReason]);
  const refresh = useCallback(() => collect(request), [collect, request]);
  useEffect(() => {
    void collect(mountRequest);
    return () => active.current?.abort();
  }, [collect, mountRequest]);
  useEffect(() => {
    if (!data) return;
    const timer = setInterval(() => setAge(ageReason(data.collectedAt, Date.now())), 1000);
    return () => clearInterval(timer);
  }, [data, ageReason]);
  const staleReason = data && (isLoading ? 'Refresh pending; showing previous snapshot' :
    error ? 'Latest refresh failed; showing previous snapshot' : age);
  return { data, retrievedAt, error, isLoading, staleReason, refresh };
}

export function useCommandSources(cluster: Observation<LiveKubernetesStatusResponse>) {
  return {
    cluster,
    policy: useSource(policy.requestGatekeeperPolicies, policy.snapshotAgeReason, mountRequests.policy),
    network: useSource(network.requestSecurityNetwork, network.snapshotAgeReason, mountRequests.network),
    identity: useSource(identity.requestIdentityWorkloads, identity.snapshotAgeReason, mountRequests.identity),
    verification: useSource(verification.requestSecurityVerification, verification.snapshotAgeReason),
  };
}

export type CommandSources = ReturnType<typeof useCommandSources>;
