import {useEffect} from 'react';
import {useReactFlow} from '@xyflow/react';

export type FlowApi = {
    fitViewToNode: (id: string) => Promise<boolean>;
};

type Props = {
    onReady: (api: FlowApi) => void;
};

export default function FlowControlsApi({onReady}: Props) {
    const {fitView} = useReactFlow();

    useEffect(() => {
        onReady({
            fitViewToNode: (id) =>
                fitView({
                    nodes: [{id}],
                    padding: 0.35,
                    duration: 250,
                    maxZoom: 1.5,
                }),
        });
    }, [fitView, onReady]);

    return null;
}
