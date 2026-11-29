import type { Observation } from '../hooks/useCommandSources';
import { policyContext, networkContext } from './commandTopology';
import type { LiveKubernetesStatusResponse } from './kubernetesStatus';

export const fixedContexts = [policyContext, networkContext] as const;
export type ClusterFeed = Observation<LiveKubernetesStatusResponse>;

export function environmentStatus(feed: ClusterFeed) {
  if (feed.staleReason) return 'Cluster status API · ' + feed.staleReason;
  if (feed.isLoading) return 'Checking cluster status API';
  return feed.data ? 'Cluster status API reachable' : 'Cluster status API unavailable';
}
