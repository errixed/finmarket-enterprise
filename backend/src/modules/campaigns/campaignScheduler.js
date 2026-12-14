import * as repository from "./campaignRepository.js";
import campaignService from "./campaignService.js";

// The versioned SCHEDULED -> ACTIVE write is the atomic claim and activation.
// No intermediate processing state can be stranded by a crash.
export function createCampaignScheduler({ repo = repository, service = campaignService,
    intervalMs = 5000, clock = () => new Date(), onError = () => console.error("Campaign scheduler iteration failed") } = {}) {
    let timer;
    let running;
    let stopped = true;
    async function processDue() {
        const campaigns = await repo.listDueCampaigns(clock());
        for (const campaign of campaigns) {
            if (stopped) break;
            try {
                await service.updateCampaign({ advisorId: campaign.advisorId,
                    campaignId: campaign._id, payload: { status: "ACTIVE" }, dueVersion: campaign.__v });
            } catch (error) {
                if ([400, 404].includes(error.statusCode)) {
                    await repo.recordActivationFailure(campaign, "Activation validation failed. Review template and eligible audience, then edit or reschedule.");
                } else if (error.statusCode !== 409) {
                    onError(); // transient infrastructure failures are retried on the next poll
                }
            }
        }
    }
    function tick() {
        if (stopped || running) return;
        running = processDue().catch(() => onError()).finally(() => { running = undefined; });
    }
    return {
        start() {
            if (!stopped) return;
            stopped = false;
            timer = setInterval(tick, intervalMs);
            timer.unref?.();
            tick();
        },
        async stop() {
            stopped = true;
            clearInterval(timer);
            await running;
        }
    };
}
const scheduler = createCampaignScheduler();
export const startCampaignScheduler = () => scheduler.start();
export const stopCampaignScheduler = () => scheduler.stop();
