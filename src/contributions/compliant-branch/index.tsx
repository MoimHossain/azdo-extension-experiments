import * as React from 'react';
import * as ReactDOM from 'react-dom';
import * as SDK from 'azure-devops-extension-sdk';
import { IHostPageLayoutService } from 'azure-devops-extension-api';

interface BranchPanelContext {
    branchName?: string;
    branchRef?: string;
    repositoryId?: string;
    repositoryName?: string;
    projectId?: string;
    projectName?: string;
}

const normalizeBranchName = (value?: string | null): string | undefined => {
    if (!value) {
        return undefined;
    }

    const trimmed = value.trim();
    if (!trimmed) {
        return undefined;
    }

    const withoutVersionPrefix = trimmed.startsWith('GB') ? trimmed.substring(2) : trimmed;
    return withoutVersionPrefix.startsWith('refs/heads/')
        ? withoutVersionPrefix.substring('refs/heads/'.length)
        : withoutVersionPrefix;
};

const coerceBranchCandidate = (candidate: any): string | undefined => {
    if (!candidate) {
        return undefined;
    }

    if (typeof candidate === 'string') {
        return candidate;
    }

    if (typeof candidate === 'object') {
        if (typeof candidate.version === 'string') {
            return candidate.version;
        }

        if (typeof candidate.name === 'string') {
            return candidate.name;
        }
    }

    return undefined;
};

const extractBranchPanelContext = (context: any): BranchPanelContext => {
    const repo = context?.gitRepository || context?.repository || context?.data?.gitRepository;
    const project = repo?.project || context?.project;

    const versionCandidates: Array<string | null | undefined> = [
        coerceBranchCandidate(context?.version),
        coerceBranchCandidate(context?.item?.version),
        coerceBranchCandidate(context?.item?.item?.version),
        coerceBranchCandidate(context?.data?.gitVersion),
        coerceBranchCandidate(context?.branch),
        coerceBranchCandidate(context?.gitBranch),
        repo?.defaultBranch,
    ];

    const resolvedVersion = versionCandidates.find((candidate) => !!candidate);
    const branchName = normalizeBranchName(resolvedVersion);
    const branchRef = branchName ? `refs/heads/${branchName}` : undefined;

    return {
        branchName,
        branchRef,
        repositoryId: repo?.id,
        repositoryName: repo?.name,
        projectId: project?.id,
        projectName: project?.name,
    };
};

function createPanelHandler(contentContributionId: string, title: string, isEdit: boolean) {
    return () => {
        'use strict';
        return {
            async execute(context?: any) {
                const extensionContext = SDK.getExtensionContext();
                const panelId = `${extensionContext.publisherId}.${extensionContext.extensionId}.${contentContributionId}`;

                console.groupCollapsed('[mh-contribution-samples] Compliant branch action context');
                console.log('Raw context:', context);
                try {
                    console.log('Context (serialized):', JSON.stringify(context, null, 2));
                } catch (error) {
                    console.warn('Context could not be stringified:', error);
                }
                console.groupEnd();

                const branchPanelContext = extractBranchPanelContext(context);

                const panelService = await SDK.getService<IHostPageLayoutService>("ms.vss-features.host-page-layout-service");
                panelService.openPanel<boolean | undefined>(
                    panelId,
                    {
                        title,
                        size: 1, // Medium panel size
                        configuration: {
                            registeredRootElement: contentContributionId,
                            isEdit,
                            branchPanelContext,
                        },
                    },
                );
            },
        };
    };
}

SDK.init().then(() => {
    // Register the handler for the menu action
    SDK.register('mh-repo-compliant-branch', createPanelHandler('mh-repo-compliant-branch-action', 'New Compliant Branch', false));
});
