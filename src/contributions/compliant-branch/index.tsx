import * as React from 'react';
import * as ReactDOM from 'react-dom';
import * as SDK from 'azure-devops-extension-sdk';
import { IHostPageLayoutService } from 'azure-devops-extension-api';

function createPanelHandler(contentContributionId: string, title: string, isEdit: boolean) {
    return () => {
        'use strict';
        return {
            async execute() {
                const extensionContext = SDK.getExtensionContext();
                const panelId = `${extensionContext.publisherId}.${extensionContext.extensionId}.${contentContributionId}`;
 
                const panelService = await SDK.getService<IHostPageLayoutService>("ms.vss-features.host-page-layout-service");
                panelService.openPanel<boolean | undefined>(
                    panelId, {
                        title,
                        size: 1, // Medium panel size
                        configuration: {
                            registeredRootElement: contentContributionId,
                            isEdit
                        }
                    });
            },
        };
    };
}

SDK.init().then(() => {
    // Register the handler for the menu action
    SDK.register('mh-repo-compliant-branch', createPanelHandler('mh-repo-compliant-branch-action', 'New Compliant Branch', false));
});
