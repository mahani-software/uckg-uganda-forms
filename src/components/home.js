import { AllCommunityModule, ModuleRegistry } from 'ag-grid-community';

ModuleRegistry.registerModules([AllCommunityModule]);

const HomePage = () => {
    return (
        <div className="w-full p-6 bg-white rounded-xl shadow-lg md:max-w-[500px]">
            <h2 className="text-2xl font-semibold mb-4 text-gray-800 no-print">
                Welcome Back!
            </h2>

            <div className="overflow-x-auto border border-gray-200 rounded-md max-h-[140vh]">
                <div className="flex flex-col items-center justify-center gap-5 p-8 text-center">
                    {/* Icon */}
                    <div className="flex h-16 w-16 items-center justify-center rounded-full bg-indigo-50 text-indigo-600">
                        <svg
                            xmlns="http://www.w3.org/2000/svg"
                            className="h-8 w-8"
                            fill="none"
                            viewBox="0 0 24 24"
                            stroke="currentColor"
                            strokeWidth={1.8}
                        >
                            <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                d="M3.75 6.75h16.5M3.75 12h16.5m-16.5 5.25h16.5"
                            />
                        </svg>
                    </div>

                    {/* Main message */}
                    <div className="space-y-2">
                        <h3 className="text-lg font-semibold text-gray-800">
                            Customize Your Workspace
                        </h3>
                        <p className="text-sm leading-relaxed text-gray-600 max-w-xs">
                            Click the <span className="font-medium text-indigo-600">menu icon</span> in the top-right corner to show or hide any components you want to view or work on in this session.
                        </p>
                    </div>

                    {/* Subtle tip */}
                    <div className="mt-1 flex items-center gap-2 rounded-lg bg-gray-50 px-4 py-2.5 text-xs text-gray-500">
                        <svg
                            xmlns="http://www.w3.org/2000/svg"
                            className="h-4 w-4 shrink-0 text-indigo-500"
                            fill="none"
                            viewBox="0 0 24 24"
                            stroke="currentColor"
                            strokeWidth={2}
                        >
                            <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                            />
                        </svg>
                        <span>Toggle components on/off anytime from the menu</span>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default HomePage;