import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Head } from '@inertiajs/react';
import DeleteUserForm from './Partials/DeleteUserForm';
import UpdatePasswordForm from './Partials/UpdatePasswordForm';
import UpdateProfileInformationForm from './Partials/UpdateProfileInformationForm';

export default function Edit({ mustVerifyEmail, status }) {
    return (
        <AuthenticatedLayout
            header={
                <h2 className="text-[15px] font-semibold text-ink">Profile</h2>
            }
        >
            <Head title="Profile" />

            <div className="app-page space-y-3">
                    <div className="atlas-panel p-4">
                        <UpdateProfileInformationForm
                            mustVerifyEmail={mustVerifyEmail}
                            status={status}
                            className="max-w-xl"
                        />
                    </div>

                    <div className="atlas-panel p-4">
                        <UpdatePasswordForm className="max-w-xl" />
                    </div>

                    <div className="atlas-panel p-4">
                        <DeleteUserForm className="max-w-xl" />
                    </div>
                </div>
        </AuthenticatedLayout>
    );
}
