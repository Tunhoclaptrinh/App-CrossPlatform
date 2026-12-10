import React from 'react';
import { AppState } from 'react-native';
import ReactTestRenderer, { act } from 'react-test-renderer';
import { useWidgetActions } from '../src/screens/EveSenseHome/useWidgetActions';
import { consumeWidgetAction } from '../src/services/device/eveSenseDevice';

jest.mock('../src/services/device/eveSenseDevice', () => ({ consumeWidgetAction: jest.fn() }));
const consume = consumeWidgetAction as jest.Mock;

describe('home screen widget actions', () => {
  const run = jest.fn();
  const Probe = ({ ready }: { ready: boolean }) => {
    useWidgetActions(ready, run);
    return null;
  };

  it('waits until Capture is ready, then runs on launch and on resume', async () => {
    let resume: (state: 'active') => void = () => undefined;
    const spy = jest.spyOn(AppState, 'addEventListener').mockImplementation((_, listener) => {
      resume = listener;
      return { remove: jest.fn() } as never;
    });
    consume.mockResolvedValueOnce('voice').mockResolvedValueOnce(undefined).mockResolvedValueOnce('camera');
    let view!: ReactTestRenderer.ReactTestRenderer;
    await act(async () => { view = ReactTestRenderer.create(<Probe ready={false} />); });
    expect(consume).not.toHaveBeenCalled();
    await act(async () => view.update(<Probe ready />));
    await act(async () => resume('active'));
    await act(async () => resume('active'));
    expect(run.mock.calls).toEqual([['voice'], ['camera']]);
    await act(async () => view.unmount());
    spy.mockRestore();
  });
});
