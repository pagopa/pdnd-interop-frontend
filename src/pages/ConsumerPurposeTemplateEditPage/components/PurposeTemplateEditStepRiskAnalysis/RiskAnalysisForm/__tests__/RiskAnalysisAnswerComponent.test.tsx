import React from 'react'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { vi } from 'vitest'
import { FormProvider, useForm, type UseFormSetValue, type UseFormWatch } from 'react-hook-form'
import { RiskAnalysisAnswerComponent } from '../RiskAnalysisAnswerComponent'
import type { RiskAnalysisTemplateAnswerAnnotation } from '@/api/api.generatedTypes'
import * as router from '@/router'
import * as PurposeTemplateMutations from '@/api/purposeTemplate/purposeTemplate.mutations'
import * as PurposeTemplateDownloads from '@/api/purposeTemplate/purposeTemplate.downloads'
import * as useDrawerStateHook from '@/hooks/useDrawerState'
import * as stores from '@/stores'
import { PageContainer } from '@/components/layout/containers'
import { usePageContainerFormDirtyState } from '@/hooks/usePageContainerFormDirtyState'
import { renderWithApplicationContext } from '@/utils/testing.utils'
import { useDialog as useRealDialog, useDialogStore } from '@/stores/dialog.store'

const purposeTemplateId = 'test-template-id'
const questionKey = 'test-question-key'

vi.spyOn(router, 'useParams').mockReturnValue({ purposeTemplateId })

const mockWatch = vi.fn()
const mockSetValue = vi.fn()
const mockShowToast = vi.fn()
const mockOpenDialog = vi.fn()
const mockOpenDrawer = vi.fn()
const mockCloseDrawer = vi.fn()
const mockSubmitError = vi.fn()

const mockAddAnnotationToAnswer = vi.fn()
const mockUpdateAnswerAnnotation = vi.fn()
const mockDeleteAnswerAnnotation = vi.fn()
const mockAddDocumentToAnnotation = vi.fn()
const mockDeleteDocumentFromAnnotation = vi.fn()
const mockUpdateDocumentPrettyName = vi.fn()
const mockDownloadAnnotationDocument = vi.fn()

vi.spyOn(stores, 'useToastNotification').mockReturnValue({
  showToast: mockShowToast,
} as never)

vi.spyOn(stores, 'useDialog').mockReturnValue({
  openDialog: mockOpenDialog,
} as never)

vi.spyOn(useDrawerStateHook, 'useDrawerState').mockReturnValue({
  isOpen: false,
  openDrawer: mockOpenDrawer,
  closeDrawer: mockCloseDrawer,
} as never)

vi.spyOn(
  PurposeTemplateMutations.PurposeTemplateMutations,
  'useUpdatePrettyNameAnnotationAssociatedDocument'
).mockReturnValue({
  mutate: mockUpdateDocumentPrettyName,
} as never)

vi.spyOn(
  PurposeTemplateMutations.PurposeTemplateMutations,
  'useAddAnnotationToAnswer'
).mockReturnValue({ mutateAsync: mockAddAnnotationToAnswer } as never)
vi.spyOn(
  PurposeTemplateMutations.PurposeTemplateMutations,
  'useUpdateAnswerAnnotation'
).mockReturnValue({ mutateAsync: mockUpdateAnswerAnnotation } as never)
vi.spyOn(
  PurposeTemplateMutations.PurposeTemplateMutations,
  'useDeleteAnswerAnnotation'
).mockReturnValue({ mutate: mockDeleteAnswerAnnotation } as never)
vi.spyOn(
  PurposeTemplateMutations.PurposeTemplateMutations,
  'useAddDocumentsToAnnotation'
).mockReturnValue({ mutate: mockAddDocumentToAnnotation } as never)
vi.spyOn(PurposeTemplateMutations.PurposeTemplateMutations, 'useDeleteDocument').mockReturnValue({
  mutate: mockDeleteDocumentFromAnnotation,
} as never)

vi.spyOn(
  PurposeTemplateDownloads.PurposeTemplateDownloads,
  'useDownloadAnnotationDocument'
).mockReturnValue(mockDownloadAnnotationDocument)

vi.mock('@/components/shared/AddAnnotationDrawer', () => ({
  AddAnnotationDrawer: ({
    isOpen,
    onClose,
    onSubmit,
    initialAnnotation,
    question,
  }: {
    isOpen: boolean
    onClose: () => void
    onSubmit: (annotation: RiskAnalysisTemplateAnswerAnnotation) => void | Promise<void>
    initialAnnotation?: RiskAnalysisTemplateAnswerAnnotation
    question: string
  }) => (
    <div data-testid="add-annotation-drawer" style={{ display: isOpen ? 'block' : 'none' }}>
      <button
        onClick={() => {
          void Promise.resolve(
            onSubmit({ id: 'test-id', text: 'Test annotation', docs: [] })
          ).catch(mockSubmitError)
        }}
      >
        Submit Annotation
      </button>
      <button onClick={onClose}>Close Drawer</button>
      {initialAnnotation && <div data-testid="initial-annotation">{initialAnnotation.text}</div>}
      <div>{question}</div>
    </div>
  ),
}))

vi.mock('@/components/layout/containers/DocumentContainer', () => ({
  DocumentContainer: ({
    doc,
    onDownload,
    onDelete,
    onUpdateDescription,
  }: {
    doc: { id: string; name: string; prettyName: string; contentType: string; checksum: string }
    onDownload: (doc: {
      id: string
      name: string
      prettyName: string
      contentType: string
      checksum: string
    }) => void
    onDelete: (doc: {
      id: string
      name: string
      prettyName: string
      contentType: string
      checksum: string
    }) => void
    onUpdateDescription: (name: string) => void
  }) => (
    <div data-testid={`document-${doc.id}`}>
      <span>{doc.prettyName}</span>
      <button onClick={() => onDownload({ ...doc })}>Download</button>
      <button onClick={() => onDelete({ ...doc })}>Delete</button>
      <button onClick={() => onUpdateDescription('Updated Name')}>Update Name</button>
    </div>
  ),
}))

type FormValues = {
  answers: Record<string, string | string[]>
  annotations: Record<string, RiskAnalysisTemplateAnswerAnnotation | undefined>
  answerIds: Record<string, string | undefined>
  assignToTemplateUsers: Record<string, boolean>
  suggestedValues: Record<string, string[]>
}

const FormWrapper: React.FC<{
  children: React.ReactNode
  defaultValues?: Partial<FormValues>
}> = ({ children, defaultValues = {} }) => {
  const formMethods = useForm<FormValues>({
    defaultValues: {
      answers: {},
      annotations: {},
      answerIds: {},
      assignToTemplateUsers: {},
      suggestedValues: {},
      ...defaultValues,
    },
  })

  formMethods.watch = mockWatch as UseFormWatch<FormValues>
  formMethods.setValue = mockSetValue as UseFormSetValue<FormValues>

  return <FormProvider {...formMethods}>{children}</FormProvider>
}

describe('RiskAnalysisAnswerComponent', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockAddAnnotationToAnswer.mockResolvedValue({
      id: 'answer-id',
      annotation: { id: 'annotation-id', text: 'Test annotation', docs: [] },
    })
    mockUpdateAnswerAnnotation.mockResolvedValue({
      id: 'annotation-id',
      text: 'Updated annotation',
      docs: [],
    })
    mockDeleteAnswerAnnotation.mockImplementation((_variables, callbacks) =>
      callbacks?.onSuccess?.()
    )
    mockAddDocumentToAnnotation.mockImplementation((_variables, callbacks) =>
      callbacks?.onSuccess?.({
        id: 'doc-id',
        name: 'test-doc.pdf',
        prettyName: 'test-doc.pdf',
        contentType: 'application/pdf',
        path: '/path/to/test-doc.pdf',
        createdAt: '2023-01-01T00:00:00Z',
        checksum: 'checksum-test',
      })
    )
    mockDeleteDocumentFromAnnotation.mockImplementation((_variables, callbacks) =>
      callbacks?.onSuccess?.()
    )
    mockWatch.mockImplementation((path: string) => {
      if (path === `annotations.${questionKey}`) return undefined
      if (path === `assignToTemplateUsers.${questionKey}`) return false
      if (path === `answers.${questionKey}`) return undefined
      if (path === `suggestedValues.${questionKey}`) return []
      if (path === `answerIds.${questionKey}`) return undefined
      return undefined
    })
  })

  describe('Rendering', () => {
    it('should render switch for non-text question types', () => {
      render(
        <FormWrapper>
          <RiskAnalysisAnswerComponent
            questionKey={questionKey}
            question="Test Question"
            questionType="radio"
          />
        </FormWrapper>
      )

      expect(screen.getByText('switchLabel')).toBeInTheDocument()
      expect(screen.getByRole('checkbox', { name: /switchLabel/i })).toBeInTheDocument()
    })

    it('should not render switch for text question type', () => {
      render(
        <FormWrapper>
          <RiskAnalysisAnswerComponent
            questionKey={questionKey}
            question="Test Question"
            questionType="text"
          />
        </FormWrapper>
      )

      expect(screen.queryByText('switchLabel')).not.toBeInTheDocument()
      expect(screen.queryByRole('checkbox', { name: /switchLabel/i })).not.toBeInTheDocument()
    })

    it('should render add annotation button when no annotation exists', () => {
      render(
        <FormWrapper>
          <RiskAnalysisAnswerComponent
            questionKey={questionKey}
            question="Test Question"
            questionType="radio"
          />
        </FormWrapper>
      )

      expect(screen.getByText('addAnnotationBtn')).toBeInTheDocument()
    })

    it('should disable add annotation button when conditions are not met', () => {
      mockWatch.mockImplementation((path: string) => {
        if (path === `answers.${questionKey}`) return undefined
        if (path === `suggestedValues.${questionKey}`) return []
        return undefined
      })

      render(
        <FormWrapper>
          <RiskAnalysisAnswerComponent
            questionKey={questionKey}
            question="Test Question"
            questionType="radio"
          />
        </FormWrapper>
      )

      const button = screen.getByText('addAnnotationBtn')
      expect(button.closest('button')).toBeDisabled()
    })

    it('should enable add annotation button when assignToTemplateUsers is true', () => {
      mockWatch.mockImplementation((path: string) => {
        if (path === `assignToTemplateUsers.${questionKey}`) return true
        return undefined
      })

      render(
        <FormWrapper>
          <RiskAnalysisAnswerComponent
            questionKey={questionKey}
            question="Test Question"
            questionType="radio"
          />
        </FormWrapper>
      )

      const button = screen.getByText('addAnnotationBtn')
      expect(button.closest('button')).not.toBeDisabled()
    })

    it('should enable add annotation button when questionValues exist', () => {
      mockWatch.mockImplementation((path: string) => {
        if (path === `answers.${questionKey}`) return ['value1']
        return undefined
      })

      render(
        <FormWrapper>
          <RiskAnalysisAnswerComponent
            questionKey={questionKey}
            question="Test Question"
            questionType="radio"
          />
        </FormWrapper>
      )

      const button = screen.getByText('addAnnotationBtn')
      expect(button.closest('button')).not.toBeDisabled()
    })

    it('should enable add annotation button when suggestedValues exist for text type', () => {
      mockWatch.mockImplementation((path: string) => {
        if (path === `suggestedValues.${questionKey}`) return ['suggested1']
        return undefined
      })

      render(
        <FormWrapper>
          <RiskAnalysisAnswerComponent
            questionKey={questionKey}
            question="Test Question"
            questionType="text"
          />
        </FormWrapper>
      )

      const button = screen.getByText('addAnnotationBtn')
      expect(button.closest('button')).not.toBeDisabled()
    })
  })

  describe('Annotation Display', () => {
    const mockAnnotation: RiskAnalysisTemplateAnswerAnnotation = {
      id: 'annotation-id',
      text: 'Test annotation text',
      docs: [],
    }

    it('should display annotation when it exists', () => {
      mockWatch.mockImplementation((path: string) => {
        if (path === `annotations.${questionKey}`) return mockAnnotation
        return undefined
      })

      render(
        <FormWrapper>
          <RiskAnalysisAnswerComponent
            questionKey={questionKey}
            question="Test Question"
            questionType="radio"
          />
        </FormWrapper>
      )

      expect(screen.getByText('annotationSectionTitle')).toBeInTheDocument()
      const annotationText = screen.getByText('Test annotation text', { selector: 'p' })
      expect(annotationText).toBeInTheDocument()
      expect(screen.getByText('editAnnotationBtn')).toBeInTheDocument()
      expect(screen.getByText('deleteAnnotationBtn')).toBeInTheDocument()
    })

    it('should not display add annotation button when annotation exists', () => {
      mockWatch.mockImplementation((path: string) => {
        if (path === `annotations.${questionKey}`) return mockAnnotation
        return undefined
      })

      render(
        <FormWrapper>
          <RiskAnalysisAnswerComponent
            questionKey={questionKey}
            question="Test Question"
            questionType="radio"
          />
        </FormWrapper>
      )

      expect(screen.queryByText('addAnnotationBtn')).not.toBeInTheDocument()
    })
  })

  describe('Annotation Management', () => {
    it('should open drawer when add annotation button is clicked', async () => {
      const user = userEvent.setup()
      mockWatch.mockImplementation((path: string) => {
        if (path === `answers.${questionKey}`) return ['value1']
        return undefined
      })

      render(
        <FormWrapper>
          <RiskAnalysisAnswerComponent
            questionKey={questionKey}
            question="Test Question"
            questionType="radio"
          />
        </FormWrapper>
      )

      const addButton = screen.getByText('addAnnotationBtn')
      await user.click(addButton)

      expect(mockOpenDrawer).toHaveBeenCalled()
    })

    it('should create new annotation when submitting without existing answerId', async () => {
      const user = userEvent.setup()
      mockWatch.mockImplementation((path: string) => {
        if (path === `annotations.${questionKey}`) return undefined
        if (path === `answerIds.${questionKey}`) return undefined
        if (path === `answers.${questionKey}`) return ['value1']
        if (path === `suggestedValues.${questionKey}`) return []
        if (path === `assignToTemplateUsers.${questionKey}`) return false
        return undefined
      })

      vi.spyOn(useDrawerStateHook, 'useDrawerState').mockReturnValue({
        isOpen: true,
        openDrawer: mockOpenDrawer,
        closeDrawer: mockCloseDrawer,
      } as never)

      render(
        <FormWrapper>
          <RiskAnalysisAnswerComponent
            questionKey={questionKey}
            question="Test Question"
            questionType="radio"
          />
        </FormWrapper>
      )

      const submitButton = screen.getByText('Submit Annotation')
      await user.click(submitButton)

      await waitFor(() => {
        expect(mockAddAnnotationToAnswer).toHaveBeenCalledWith({
          purposeTemplateId,
          answerRequest: {
            answerKey: questionKey,
            answerData: {
              values: ['value1'],
              editable: false,
              annotation: { text: 'Test annotation' },
              suggestedValues: [],
            },
          },
        })
      })

      expect(mockSetValue).toHaveBeenCalledWith(`answerIds.${questionKey}`, 'answer-id', {
        shouldDirty: true,
      })
      expect(mockSetValue).toHaveBeenCalledWith(
        `annotations.${questionKey}`,
        expect.objectContaining({ text: 'Test annotation' }),
        { shouldDirty: true }
      )
    })

    it('should update existing annotation when answerId exists', async () => {
      const user = userEvent.setup()
      const existingAnnotation: RiskAnalysisTemplateAnswerAnnotation = {
        id: 'annotation-id',
        text: 'Existing annotation',
        docs: [],
      }

      mockWatch.mockImplementation((path: string) => {
        if (path === `annotations.${questionKey}`) return existingAnnotation
        if (path === `answerIds.${questionKey}`) return 'existing-answer-id'
        return undefined
      })

      vi.spyOn(useDrawerStateHook, 'useDrawerState').mockReturnValue({
        isOpen: true,
        openDrawer: mockOpenDrawer,
        closeDrawer: mockCloseDrawer,
      } as never)

      render(
        <FormWrapper>
          <RiskAnalysisAnswerComponent
            questionKey={questionKey}
            question="Test Question"
            questionType="radio"
          />
        </FormWrapper>
      )

      const submitButton = screen.getByText('Submit Annotation')
      await user.click(submitButton)

      await waitFor(() => {
        expect(mockUpdateAnswerAnnotation).toHaveBeenCalledWith({
          purposeTemplateId,
          answerId: 'existing-answer-id',
          annotationText: { text: 'Test annotation' },
        })
      })

      expect(mockSetValue).toHaveBeenCalledWith(
        `annotations.${questionKey}`,
        expect.objectContaining({ text: 'Updated annotation' }),
        { shouldDirty: true }
      )
    })

    it('does not save a new annotation locally when the mutation fails', async () => {
      const user = userEvent.setup()
      mockAddAnnotationToAnswer.mockRejectedValueOnce(new Error('Save failed'))
      mockWatch.mockImplementation((path: string) => {
        if (path === `answerIds.${questionKey}`) return undefined
        if (path === `answers.${questionKey}`) return ['value1']
        if (path === `suggestedValues.${questionKey}`) return []
        if (path === `assignToTemplateUsers.${questionKey}`) return false
        return undefined
      })
      vi.spyOn(useDrawerStateHook, 'useDrawerState').mockReturnValue({
        isOpen: true,
        openDrawer: mockOpenDrawer,
        closeDrawer: mockCloseDrawer,
      } as never)

      render(
        <FormWrapper>
          <RiskAnalysisAnswerComponent
            questionKey={questionKey}
            question="Test Question"
            questionType="radio"
          />
        </FormWrapper>
      )

      await user.click(screen.getByText('Submit Annotation'))

      expect(mockAddAnnotationToAnswer).toHaveBeenCalledWith(
        expect.objectContaining({ purposeTemplateId })
      )
      await waitFor(() => expect(mockSubmitError).toHaveBeenCalledWith(expect.any(Error)))
      expect(mockSetValue).not.toHaveBeenCalled()
      expect(mockShowToast).not.toHaveBeenCalled()
    })

    it('does not update an existing annotation locally when the mutation fails', async () => {
      const user = userEvent.setup()
      mockUpdateAnswerAnnotation.mockRejectedValueOnce(new Error('Update failed'))
      mockWatch.mockImplementation((path: string) => {
        if (path === `answerIds.${questionKey}`) return 'existing-answer-id'
        return undefined
      })
      render(
        <FormWrapper>
          <RiskAnalysisAnswerComponent
            questionKey={questionKey}
            question="Test Question"
            questionType="radio"
          />
        </FormWrapper>
      )
      await user.click(screen.getByText('Submit Annotation'))
      await waitFor(() => expect(mockSubmitError).toHaveBeenCalledWith(expect.any(Error)))
      expect(mockUpdateAnswerAnnotation).toHaveBeenCalledWith({
        purposeTemplateId,
        answerId: 'existing-answer-id',
        annotationText: { text: 'Test annotation' },
      })
      expect(mockSetValue).not.toHaveBeenCalled()
      expect(mockShowToast).not.toHaveBeenCalled()
    })

    it('should delete annotation when delete button is clicked', async () => {
      const user = userEvent.setup()
      const mockAnnotation: RiskAnalysisTemplateAnswerAnnotation = {
        id: 'annotation-id',
        text: 'Test annotation',
        docs: [],
      }

      mockWatch.mockImplementation((path: string) => {
        if (path === `annotations.${questionKey}`) return mockAnnotation
        if (path === `answerIds.${questionKey}`) return 'answer-id'
        return undefined
      })

      mockOpenDialog.mockImplementation(({ onProceed }: { onProceed: () => void }) => {
        onProceed()
      })

      render(
        <FormWrapper>
          <RiskAnalysisAnswerComponent
            questionKey={questionKey}
            question="Test Question"
            questionType="radio"
          />
        </FormWrapper>
      )

      const deleteButton = screen.getByText('deleteAnnotationBtn')
      await user.click(deleteButton)

      await waitFor(() => {
        expect(mockOpenDialog).toHaveBeenCalledWith(
          expect.objectContaining({
            type: 'deleteAnnotation',
            onProceed: expect.any(Function),
          })
        )
        expect(mockDeleteAnswerAnnotation).toHaveBeenCalledWith(
          { purposeTemplateId, answerId: 'answer-id' },
          expect.objectContaining({ onSuccess: expect.any(Function) })
        )
        expect(mockSetValue).toHaveBeenCalledWith(`annotations.${questionKey}`, undefined, {
          shouldDirty: true,
        })
        expect(mockSetValue).toHaveBeenCalledWith(`answerIds.${questionKey}`, undefined, {
          shouldDirty: true,
        })
      })
    })

    it('keeps an annotation when its delete mutation fails', async () => {
      const user = userEvent.setup()
      mockDeleteAnswerAnnotation.mockImplementationOnce(() => undefined)
      const annotation: RiskAnalysisTemplateAnswerAnnotation = {
        id: 'annotation-id',
        text: 'Test annotation',
        docs: [],
      }
      mockWatch.mockImplementation((path: string) => {
        if (path === `annotations.${questionKey}`) return annotation
        if (path === `answerIds.${questionKey}`) return 'answer-id'
        return undefined
      })
      mockOpenDialog.mockImplementation(({ onProceed }: { onProceed: () => void }) => onProceed())

      render(
        <FormWrapper>
          <RiskAnalysisAnswerComponent
            questionKey={questionKey}
            question="Test Question"
            questionType="radio"
          />
        </FormWrapper>
      )

      await user.click(screen.getByText('deleteAnnotationBtn'))
      expect(mockDeleteAnswerAnnotation).toHaveBeenCalledWith(
        { purposeTemplateId, answerId: 'answer-id' },
        expect.objectContaining({ onSuccess: expect.any(Function) })
      )
      expect(mockSetValue).not.toHaveBeenCalled()
      expect(mockShowToast).not.toHaveBeenCalled()
    })

    it('deletes a local-only annotation without calling a mutation', async () => {
      const user = userEvent.setup()
      const annotation: RiskAnalysisTemplateAnswerAnnotation = {
        id: 'annotation-id',
        text: 'Local annotation',
        docs: [],
      }
      mockWatch.mockImplementation((path: string) => {
        if (path === `annotations.${questionKey}`) return annotation
        if (path === `answerIds.${questionKey}`) return undefined
        return undefined
      })
      mockOpenDialog.mockImplementation(({ onProceed }: { onProceed: () => void }) => onProceed())
      render(
        <FormWrapper>
          <RiskAnalysisAnswerComponent
            questionKey={questionKey}
            question="Test Question"
            questionType="radio"
          />
        </FormWrapper>
      )

      await user.click(screen.getByText('deleteAnnotationBtn'))
      expect(mockDeleteAnswerAnnotation).not.toHaveBeenCalled()
      expect(mockSetValue).toHaveBeenCalledWith(`annotations.${questionKey}`, undefined, {
        shouldDirty: true,
      })
      expect(mockShowToast).toHaveBeenCalledWith(
        'notifications.annotationDeletedSuccess',
        'success'
      )
    })
  })

  describe('Document Management', () => {
    const mockAnnotationWithDocs: RiskAnalysisTemplateAnswerAnnotation = {
      id: 'annotation-id',
      text: 'Test annotation',
      docs: [
        {
          id: 'doc-1',
          name: 'doc1.pdf',
          prettyName: 'Document 1',
          contentType: 'application/pdf',
          path: '/path/to/doc1.pdf',
          createdAt: '2023-01-01T00:00:00Z',
          checksum: 'checksum-1',
        },
      ],
    }

    it('should show add document button when annotation exists and no documents', () => {
      const mockAnnotation: RiskAnalysisTemplateAnswerAnnotation = {
        id: 'annotation-id',
        text: 'Test annotation',
        docs: [],
      }

      mockWatch.mockImplementation((path: string) => {
        if (path === `annotations.${questionKey}`) return mockAnnotation
        return undefined
      })

      render(
        <FormWrapper>
          <RiskAnalysisAnswerComponent
            questionKey={questionKey}
            question="Test Question"
            questionType="radio"
          />
        </FormWrapper>
      )

      expect(screen.getByText('addDocumentBtn')).toBeInTheDocument()
    })

    it('should display documents when they exist', () => {
      mockWatch.mockImplementation((path: string) => {
        if (path === `annotations.${questionKey}`) return mockAnnotationWithDocs
        return undefined
      })

      render(
        <FormWrapper>
          <RiskAnalysisAnswerComponent
            questionKey={questionKey}
            question="Test Question"
            questionType="radio"
          />
        </FormWrapper>
      )

      expect(screen.getByTestId('document-doc-1')).toBeInTheDocument()
      expect(screen.getByText('Document 1')).toBeInTheDocument()
    })

    it('should prevent adding more than 2 documents', async () => {
      const annotationWithMaxDocs: RiskAnalysisTemplateAnswerAnnotation = {
        id: 'annotation-id',
        text: 'Test annotation',
        docs: [
          {
            id: 'doc-1',
            name: 'doc1.pdf',
            prettyName: 'Doc 1',
            contentType: 'application/pdf',
            path: '/path/to/doc1.pdf',
            createdAt: '2023-01-01T00:00:00Z',
            checksum: 'checksum-1',
          },
          {
            id: 'doc-2',
            name: 'doc2.pdf',
            prettyName: 'Doc 2',
            contentType: 'application/pdf',
            path: '/path/to/doc2.pdf',
            createdAt: '2023-01-01T00:00:00Z',
            checksum: 'checksum-2',
          },
        ],
      }

      mockWatch.mockImplementation((path: string) => {
        if (path === `annotations.${questionKey}`) return annotationWithMaxDocs
        if (path === `annotations.${questionKey}.docs`) return annotationWithMaxDocs.docs
        return undefined
      })

      render(
        <FormWrapper>
          <RiskAnalysisAnswerComponent
            questionKey={questionKey}
            question="Test Question"
            questionType="radio"
          />
        </FormWrapper>
      )

      expect(screen.queryByText('addDocumentBtn')).not.toBeInTheDocument()
    })

    it('should upload document successfully', async () => {
      const user = userEvent.setup()
      const mockFile = new File(['content'], 'test.pdf', { type: 'application/pdf' })

      mockWatch.mockImplementation((path: string) => {
        if (path === `annotations.${questionKey}`) return mockAnnotationWithDocs
        if (path === `annotations.${questionKey}.docs`) return mockAnnotationWithDocs.docs
        if (path === `answerIds.${questionKey}`) return 'answer-id'
        return undefined
      })

      render(
        <FormWrapper>
          <RiskAnalysisAnswerComponent
            questionKey={questionKey}
            question="Test Question"
            questionType="radio"
          />
        </FormWrapper>
      )

      const addDocButton = screen.getByText('addDocumentBtn')
      await user.click(addDocButton)

      const fileInput = document.querySelector('input[type="file"]') as HTMLInputElement
      if (fileInput) {
        await user.upload(fileInput, mockFile)

        await waitFor(() => {
          const uploadButton = screen.getByText('uploadBtn')
          expect(uploadButton).toBeInTheDocument()
        })

        const uploadButton = screen.getByText('uploadBtn')
        await user.click(uploadButton)

        await waitFor(() => {
          expect(mockAddDocumentToAnnotation).toHaveBeenCalledWith(
            {
              purposeTemplateId,
              answerId: 'answer-id',
              documentPayload: { prettyName: 'test.pdf', doc: mockFile },
            },
            expect.objectContaining({ onSuccess: expect.any(Function) })
          )
        })
      }
    })

    it('keeps the upload available for retry when the mutation fails', async () => {
      const user = userEvent.setup()
      const mockFile = new File(['content'], 'test.pdf', { type: 'application/pdf' })
      mockAddDocumentToAnnotation.mockImplementationOnce(() => undefined)
      mockWatch.mockImplementation((path: string) => {
        if (path === `annotations.${questionKey}`) return mockAnnotationWithDocs
        if (path === `annotations.${questionKey}.docs`) return mockAnnotationWithDocs.docs
        if (path === `answerIds.${questionKey}`) return 'existing-answer-id'
        return undefined
      })
      const { container } = render(
        <FormWrapper>
          <RiskAnalysisAnswerComponent
            questionKey={questionKey}
            question="Test Question"
            questionType="radio"
          />
        </FormWrapper>
      )

      await user.click(screen.getByText('addDocumentBtn'))
      const fileInput = container.querySelector<HTMLInputElement>('input[type="file"]')
      if (!fileInput) throw new Error('Document upload input is missing')
      await user.upload(fileInput, mockFile)
      await user.click(screen.getByRole('button', { name: 'uploadBtn' }))

      expect(mockAddDocumentToAnnotation).toHaveBeenCalledWith(
        {
          purposeTemplateId,
          answerId: 'existing-answer-id',
          documentPayload: { prettyName: mockFile.name, doc: mockFile },
        },
        expect.objectContaining({ onSuccess: expect.any(Function) })
      )
      expect(mockSetValue).not.toHaveBeenCalled()
      expect(screen.getByTestId('document-doc-1')).toBeInTheDocument()
      expect(screen.queryByTestId('document-doc-id')).not.toBeInTheDocument()
      expect(screen.getByText(mockFile.name)).toBeVisible()
      expect(screen.getByRole('button', { name: 'uploadBtn' }).closest('form')).toBeVisible()
      expect(screen.getByRole('button', { name: 'uploadBtn' })).toBeEnabled()
      expect(mockShowToast).not.toHaveBeenCalled()
    })

    it('should delete document successfully', async () => {
      const user = userEvent.setup()

      mockWatch.mockImplementation((path: string) => {
        if (path === `annotations.${questionKey}`) return mockAnnotationWithDocs
        if (path === `annotations.${questionKey}.docs`) return mockAnnotationWithDocs.docs
        if (path === `answerIds.${questionKey}`) return 'answer-id'
        return undefined
      })

      render(
        <FormWrapper>
          <RiskAnalysisAnswerComponent
            questionKey={questionKey}
            question="Test Question"
            questionType="radio"
          />
        </FormWrapper>
      )

      const deleteButton = screen.getByText('Delete')
      await user.click(deleteButton)

      await waitFor(() => {
        expect(mockDeleteDocumentFromAnnotation).toHaveBeenCalledWith(
          { purposeTemplateId, answerId: 'answer-id', documentId: 'doc-1' },
          expect.objectContaining({ onSuccess: expect.any(Function) })
        )
        expect(mockSetValue).toHaveBeenCalledWith(`annotations.${questionKey}.docs`, [], {
          shouldDirty: true,
        })
      })
    })

    it('deletes a local-only document and shows local success feedback', async () => {
      const user = userEvent.setup()
      mockWatch.mockImplementation((path: string) => {
        if (path === `annotations.${questionKey}`) return mockAnnotationWithDocs
        if (path === `annotations.${questionKey}.docs`) return mockAnnotationWithDocs.docs
        if (path === `answerIds.${questionKey}`) return undefined
        return undefined
      })
      render(
        <FormWrapper>
          <RiskAnalysisAnswerComponent
            questionKey={questionKey}
            question="Test Question"
            questionType="radio"
          />
        </FormWrapper>
      )

      await user.click(screen.getByText('Delete'))
      expect(mockDeleteDocumentFromAnnotation).not.toHaveBeenCalled()
      expect(mockSetValue).toHaveBeenCalledWith(`annotations.${questionKey}.docs`, [], {
        shouldDirty: true,
      })
      expect(mockShowToast).toHaveBeenCalledWith('notifications.documentDeletedSuccess', 'success')
    })

    it('should download document', async () => {
      const user = userEvent.setup()

      mockWatch.mockImplementation((path: string) => {
        if (path === `annotations.${questionKey}`) return mockAnnotationWithDocs
        if (path === `annotations.${questionKey}.docs`) return mockAnnotationWithDocs.docs
        if (path === `answerIds.${questionKey}`) return 'answer-id'
        return undefined
      })

      render(
        <FormWrapper>
          <RiskAnalysisAnswerComponent
            questionKey={questionKey}
            question="Test Question"
            questionType="radio"
          />
        </FormWrapper>
      )

      const downloadButton = screen.getByText('Download')
      await user.click(downloadButton)

      expect(mockDownloadAnnotationDocument).toHaveBeenCalledWith(
        {
          purposeTemplateId,
          answerId: 'answer-id',
          documentId: 'doc-1',
        },
        expect.stringContaining('')
      )
    })

    it('should update document pretty name', async () => {
      const user = userEvent.setup()

      mockWatch.mockImplementation((path: string) => {
        if (path === `annotations.${questionKey}`) return mockAnnotationWithDocs
        if (path === `annotations.${questionKey}.docs`) return mockAnnotationWithDocs.docs
        if (path === `answerIds.${questionKey}`) return 'answer-id'
        return undefined
      })

      render(
        <FormWrapper>
          <RiskAnalysisAnswerComponent
            questionKey={questionKey}
            question="Test Question"
            questionType="radio"
          />
        </FormWrapper>
      )

      const updateButton = screen.getByText('Update Name')
      await user.click(updateButton)

      expect(mockUpdateDocumentPrettyName).toHaveBeenCalledWith(
        {
          purposeTemplateId,
          answerId: 'answer-id',
          documentId: 'doc-1',
          prettyName: 'Updated Name',
        },
        expect.objectContaining({
          onSuccess: expect.any(Function) as (data: unknown) => void,
        })
      )
    })
  })

  describe('assignToTemplateUsers Switch', () => {
    it('should clear answer field when assignToTemplateUsers is set to true', async () => {
      const user = userEvent.setup()
      let assignToTemplateUsers = false

      mockWatch.mockImplementation((path: string) => {
        if (path === `assignToTemplateUsers.${questionKey}`) return assignToTemplateUsers
        if (path === `answers.${questionKey}`) return 'some-answer'
        return undefined
      })

      const { rerender } = render(
        <FormWrapper>
          <RiskAnalysisAnswerComponent
            questionKey={questionKey}
            question="Test Question"
            questionType="radio"
          />
        </FormWrapper>
      )

      const switchElement = screen.getByRole('checkbox', { name: /switchLabel/i })
      await user.click(switchElement)

      assignToTemplateUsers = true
      mockWatch.mockImplementation((path: string) => {
        if (path === `assignToTemplateUsers.${questionKey}`) return true
        if (path === `answers.${questionKey}`) return 'some-answer'
        return undefined
      })

      rerender(
        <FormWrapper>
          <RiskAnalysisAnswerComponent
            questionKey={questionKey}
            question="Test Question"
            questionType="radio"
          />
        </FormWrapper>
      )

      await waitFor(() => {
        expect(mockSetValue).toHaveBeenCalledWith(`answers.${questionKey}`, '', {
          shouldDirty: true,
        })
      })
    })
  })

  describe('PageContainer unsaved changes for the annotation document form', () => {
    const exitDialog = { name: 'exitDialog.title' }
    const pendingFile = new File(['content'], 'pending.pdf', { type: 'application/pdf' })

    // Outer risk analysis form registered like RiskAnalysisFormTemplate; it stays clean because
    // watch/setValue are mocked, so only the inner annotation-document form can be dirty.
    const RegisteredOuterFormWrapper: React.FC<{ children: React.ReactNode }> = ({ children }) => {
      const formMethods = useForm<FormValues>({
        defaultValues: {
          answers: {},
          annotations: {},
          answerIds: {},
          assignToTemplateUsers: {},
          suggestedValues: {},
        },
      })
      usePageContainerFormDirtyState(formMethods.control)

      formMethods.watch = mockWatch as UseFormWatch<FormValues>
      formMethods.setValue = mockSetValue as UseFormSetValue<FormValues>

      return <FormProvider {...formMethods}>{children}</FormProvider>
    }

    const renderInWizard = () =>
      renderWithApplicationContext(
        // Prevents the exit link from navigating so the prompt state can be asserted repeatedly
        <div
          onClickCapture={(event) => {
            if ((event.target as Element).closest('a')) event.preventDefault()
          }}
        >
          <PageContainer navigation={{ mode: 'wizard', exitAction: { to: 'DEFAULT' } }}>
            <RegisteredOuterFormWrapper>
              <RiskAnalysisAnswerComponent
                questionKey={questionKey}
                question="Test Question"
                questionType="radio"
              />
            </RegisteredOuterFormWrapper>
          </PageContainer>
        </div>,
        { withRouterContext: true, withDialogContext: true }
      )

    const getFileInput = () => document.querySelector('input[type="file"]') as HTMLInputElement

    const clickExit = (user: ReturnType<typeof userEvent.setup>) =>
      user.click(screen.getByRole('link', { name: 'exitButton' }))

    const cancelExit = async (user: ReturnType<typeof userEvent.setup>) => {
      await user.click(screen.getByRole('button', { name: 'exitDialog.cancelButton' }))
      await waitFor(() => expect(screen.queryByRole('dialog', exitDialog)).not.toBeInTheDocument())
    }

    beforeEach(() => {
      // The real dialog store is needed to render and cancel the PageNavigation exit dialog
      vi.mocked(stores.useDialog).mockImplementation(useRealDialog)
      mockWatch.mockImplementation((path: string) => {
        if (path === `annotations.${questionKey}`)
          return { id: 'annotation-id', text: 'Test annotation', docs: [] }
        if (path === `annotations.${questionKey}.docs`) return []
        if (path === `answerIds.${questionKey}`) return 'answer-id'
        return undefined
      })
    })

    afterEach(() => {
      useDialogStore.getState().closeDialog()
      vi.mocked(stores.useDialog).mockReturnValue({ openDialog: mockOpenDialog } as never)
    })

    it('does not prompt on exit when the document input is open but no file is selected', async () => {
      const user = userEvent.setup()
      renderInWizard()

      await clickExit(user)
      expect(screen.queryByRole('dialog', exitDialog)).not.toBeInTheDocument()

      await user.click(screen.getByText('addDocumentBtn'))
      await clickExit(user)
      expect(screen.queryByRole('dialog', exitDialog)).not.toBeInTheDocument()
    })

    it('prompts on exit for a pending annotation document, keeps it on cancel and stops after removal', async () => {
      const user = userEvent.setup()
      renderInWizard()

      await user.click(screen.getByText('addDocumentBtn'))
      await user.upload(getFileInput(), pendingFile)
      await screen.findByText('uploadBtn')

      await clickExit(user)
      expect(screen.getByRole('dialog', exitDialog)).toBeInTheDocument()

      await cancelExit(user)
      expect(screen.getByText('uploadBtn')).toBeInTheDocument()

      await clickExit(user)
      expect(screen.getByRole('dialog', exitDialog)).toBeInTheDocument()
      await cancelExit(user)

      const removeFileButton = screen
        .getAllByTestId('CloseIcon')
        .map((icon) => icon.closest('button'))
        .find((button) => button && !button.closest('nav, a'))
      await user.click(removeFileButton!)
      await waitFor(() => expect(screen.queryByText('uploadBtn')).not.toBeInTheDocument())

      await clickExit(user)
      expect(screen.queryByRole('dialog', exitDialog)).not.toBeInTheDocument()
    })

    it('does not prompt on exit after the pending annotation document has been uploaded', async () => {
      const user = userEvent.setup()
      renderInWizard()

      await user.click(screen.getByText('addDocumentBtn'))
      await user.upload(getFileInput(), pendingFile)
      await user.click(await screen.findByText('uploadBtn'))

      await waitFor(() =>
        expect(mockShowToast).toHaveBeenCalledWith(
          'notifications.documentUploadedSuccess',
          'success'
        )
      )
      await clickExit(user)

      expect(screen.queryByRole('dialog', exitDialog)).not.toBeInTheDocument()
    })

    it('does not prompt on exit after the annotation holding a pending document is deleted', async () => {
      const user = userEvent.setup()
      renderInWizard()

      await user.click(screen.getByText('addDocumentBtn'))
      await user.upload(getFileInput(), pendingFile)
      await screen.findByText('uploadBtn')

      await user.click(screen.getByText('deleteAnnotationBtn'))
      await user.click(await screen.findByRole('button', { name: 'proceedLabel' }))
      await waitFor(() =>
        expect(mockShowToast).toHaveBeenCalledWith(
          'notifications.annotationDeletedSuccess',
          'success'
        )
      )

      await clickExit(user)

      expect(screen.queryByRole('dialog', exitDialog)).not.toBeInTheDocument()
    })
  })
})
